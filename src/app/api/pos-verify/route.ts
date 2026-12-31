import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/auth";
import { normalizeClaimCode } from "@/lib/claim-code";
import { prisma } from "@/lib/db";
import { allowRequest, clientIp } from "@/lib/rate-limit";

const confirmSchema = z.object({
  claimCode: z.string().min(4).max(20),
});

export async function GET(request: Request) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  if (!allowRequest(`pos:${clientIp(request)}`, 60, 60_000)) {
    return NextResponse.json({ error: "Terlalu banyak pencarian. Tunggu sebentar." }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get("recent") === "1") {
    const recentOrders = await prisma.order.findMany({
      where: { status: "CLAIMED" },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { items: true },
    });
    return NextResponse.json({
      orders: recentOrders.map((order) => ({
        id: order.id,
        claimCode: order.claimCode,
        buyerName: order.buyerName,
        total: order.total,
        itemCount: order.items.reduce((sum, i) => sum + i.qty, 0),
        pickupDeadline: order.pickupDeadline,
      })),
    });
  }

  const rawCode = searchParams.get("claimCode") || "";
  const claimCode = normalizeClaimCode(rawCode);
  if (!claimCode) {
    return NextResponse.json({ error: "Masukkan claimCode." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { claimCode },
    include: {
      items: {
        include: {
          promoItem: {
            include: { batch: { include: { product: true } } },
          },
        },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Pesanan dengan kode tersebut tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({
    order: {
      id: order.id,
      claimCode: order.claimCode,
      buyerName: order.buyerName,
      status: order.status,
      total: order.total,
      totalSaved: order.totalSaved,
      pickupDeadline: order.pickupDeadline,
      pickedUpAt: order.pickedUpAt,
      items: order.items.map((item) => ({
        name: item.promoItem.batch.product.name,
        qty: item.qty,
        unitPrice: item.unitPrice,
      })),
    },
  });
}

export async function POST(request: Request) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  if (!allowRequest(`pos-confirm:${clientIp(request)}`, 20, 60_000)) {
    return NextResponse.json({ error: "Terlalu banyak percobaan konfirmasi. Coba lagi sebentar." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Kode pengambilan tidak valid." }, { status: 400 });
  }

  const claimCode = normalizeClaimCode(parsed.data.claimCode);
  const existing = await prisma.order.findUnique({ where: { claimCode } });
  if (!existing) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  const updated = await prisma.order.updateMany({
    where: { id: existing.id, status: "CLAIMED" },
    data: { status: "PICKED_UP", pickedUpAt: new Date() },
  });

  if (updated.count === 0) {
    return NextResponse.json({ error: "Pesanan ini sudah diambil sebelumnya." }, { status: 409 });
  }

  await prisma.auditLog.create({
    data: {
      actor: session.user.email,
      action: "POS_PICKUP_CONFIRMED",
      entityId: existing.id,
      note: `Pesanan ${claimCode} diserahkan ke ${existing.buyerName}.`,
    },
  });

  return NextResponse.json({ ok: true, status: "PICKED_UP", claimCode });
}
