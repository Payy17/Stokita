import { NextResponse } from "next/server";
import { z } from "zod";
import { generateClaimCode } from "@/lib/claim-code";
import { prisma } from "@/lib/db";
import { allowRequest, clientIp } from "@/lib/rate-limit";
import { normalizeActiveSessionWindow, sessionState } from "@/lib/wib";

const checkoutSchema = z.object({
  buyerName: z.string().trim().min(2).max(80),
  items: z
    .array(
      z.object({
        promoItemId: z.string().min(1),
        qty: z.number().int().min(1).max(50),
      })
    )
    .min(1)
    .max(20),
});

class CheckoutError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function POST(request: Request) {
  if (!allowRequest(`checkout:${clientIp(request)}`, 20, 60_000)) {
    return NextResponse.json({ error: "Terlalu banyak transaksi dalam waktu singkat." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Nama pembeli dan daftar belanja wajib diisi dengan benar." }, { status: 422 });
  }

  const now = new Date();
  const merged = new Map<string, number>();
  for (const line of parsed.data.items) {
    merged.set(line.promoItemId, (merged.get(line.promoItemId) || 0) + line.qty);
  }
  const normalizedLines = Array.from(merged.entries()).map(([promoItemId, qty]) => ({ promoItemId, qty }));
  const totalRequestedQty = normalizedLines.reduce((sum, line) => sum + line.qty, 0);
  if (totalRequestedQty > 30) {
    return NextResponse.json({ error: "Maksimal 30 unit per pesanan agar stok merata untuk pembeli lain." }, { status: 422 });
  }

  try {
    const order = await prisma.$transaction(async (tx) => {
      const promoItems = await tx.promoItem.findMany({
        where: { id: { in: normalizedLines.map((line) => line.promoItemId) }, selected: true },
        include: {
          draft: true,
          batch: { include: { product: true } },
        },
      });

      if (promoItems.length !== normalizedLines.length) {
        throw new CheckoutError("Beberapa produk tidak tersedia.", 404);
      }

      const itemMap = new Map(promoItems.map((item) => [item.id, item]));
      const activeDraft = promoItems[0].draft;
      if (activeDraft.status !== "APPROVED") {
        throw new CheckoutError("Promo belum disetujui untuk dijual.", 423);
      }

      const normalizedWindow = normalizeActiveSessionWindow(
        { releaseAt: activeDraft.releaseAt, endsAt: activeDraft.endsAt },
        now
      );
      const currentState = sessionState(now, normalizedWindow);
      if (currentState !== "LIVE") {
        throw new CheckoutError(
          currentState === "UPCOMING"
            ? "Sesi flash sale belum dibuka (mulai 16:00 WIB)."
            : "Sesi flash sale hari ini sudah ditutup.",
          423
        );
      }

      let total = 0;
      let totalSaved = 0;
      const receiptItems: Array<{ promoItemId: string; name: string; qty: number; unitPrice: number; originalPrice: number }> = [];

      for (const line of normalizedLines) {
        const promoItem = itemMap.get(line.promoItemId);
        if (!promoItem || promoItem.draftId !== activeDraft.id) {
          throw new CheckoutError("Produk tidak valid dalam sesi ini.", 422);
        }

        const updated = await tx.promoItem.updateMany({
          where: {
            id: promoItem.id,
            stockLeft: { gte: line.qty },
          },
          data: {
            stockLeft: { decrement: line.qty },
          },
        });

        if (updated.count === 0) {
          throw new CheckoutError(
            `Stok ${promoItem.batch.product.name} tidak mencukupi atau sudah habis.`,
            409
          );
        }

        total += promoItem.finalPrice * line.qty;
        totalSaved += (promoItem.originalPrice - promoItem.finalPrice) * line.qty;
        receiptItems.push({
          promoItemId: promoItem.id,
          name: promoItem.batch.product.name,
          qty: line.qty,
          unitPrice: promoItem.finalPrice,
          originalPrice: promoItem.originalPrice,
        });
      }

      const createdOrder = await tx.order.create({
        data: {
          claimCode: generateClaimCode(),
          buyerName: parsed.data.buyerName,
          status: "CLAIMED",
          total,
          totalSaved,
          pickupDeadline: normalizedWindow.endsAt,
          items: {
            create: receiptItems.map((line) => ({
              promoItemId: line.promoItemId,
              qty: line.qty,
              unitPrice: line.unitPrice,
              originalPrice: line.originalPrice,
            })),
          },
        },
      });

      return {
        id: createdOrder.id,
        claimCode: createdOrder.claimCode,
        buyerName: createdOrder.buyerName,
        status: createdOrder.status,
        total: createdOrder.total,
        totalSaved: createdOrder.totalSaved,
        pickupDeadline: createdOrder.pickupDeadline,
        items: receiptItems,
      };
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Transaksi gagal diproses. Silakan coba lagi." }, { status: 500 });
  }
}
