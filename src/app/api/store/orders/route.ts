import { NextResponse } from "next/server";
import { normalizeClaimCode } from "@/lib/claim-code";
import { prisma } from "@/lib/db";
import { allowRequest, clientIp } from "@/lib/rate-limit";

export async function GET(request: Request) {
  if (!allowRequest(`store-orders:${clientIp(request)}`, 60, 60_000)) {
    return NextResponse.json({ error: "Terlalu banyak permintaan." }, { status: 429 });
  }

  const url = new URL(request.url);
  const rawCodes = url.searchParams.get("codes") || "";
  const codes = Array.from(
    new Set(
      rawCodes
        .split(",")
        .map((c) => normalizeClaimCode(c))
        .filter((c) => /^STK-[A-Z0-9]{4,8}$/.test(c))
    )
  ).slice(0, 20);

  if (codes.length === 0) {
    return NextResponse.json({ orders: [] });
  }

  const orders = await prisma.order.findMany({
    where: { claimCode: { in: codes } },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        include: {
          promoItem: {
            include: {
              batch: {
                include: {
                  product: { select: { name: true } },
                },
              },
            },
          },
        },
      },
    },
  });

  return NextResponse.json({
    orders: orders.map((order) => ({
      claimCode: order.claimCode,
      buyerName: order.buyerName,
      status: order.status,
      total: order.total,
      totalSaved: order.totalSaved,
      pickupDeadline: order.pickupDeadline,
      createdAt: order.createdAt,
      pickedUpAt: order.pickedUpAt,
      items: order.items.map((line) => ({
        name: line.promoItem.batch.product.name,
        qty: line.qty,
        unitPrice: line.unitPrice,
      })),
    })),
  });
}
