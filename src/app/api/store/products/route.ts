import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { normalizeActiveSessionWindow, sessionState, wibDateKey } from "@/lib/wib";

export async function GET() {
  const now = new Date();
  const todayKey = wibDateKey(now);

  const draft =
    (await prisma.promoDraft.findFirst({
      where: { status: "APPROVED", promoDate: todayKey },
      include: {
        items: {
          where: { selected: true },
          include: { batch: { include: { product: true } } },
          orderBy: [{ stockLeft: "desc" }, { discountPct: "desc" }],
        },
      },
      orderBy: { decidedAt: "desc" },
    })) ||
    (await prisma.promoDraft.findFirst({
      where: { status: "APPROVED" },
      include: {
        items: {
          where: { selected: true },
          include: { batch: { include: { product: true } } },
          orderBy: [{ stockLeft: "desc" }, { discountPct: "desc" }],
        },
      },
      orderBy: { createdAt: "desc" },
    }));

  if (!draft) {
    return NextResponse.json({
      session: null,
      items: [],
    });
  }

  const normalizedWindow = normalizeActiveSessionWindow(
    { releaseAt: draft.releaseAt, endsAt: draft.endsAt },
    now
  );
  const state = sessionState(now, normalizedWindow);

  return NextResponse.json({
    session: {
      draftId: draft.id,
      promoDate: todayKey,
      releaseAt: normalizedWindow.releaseAt,
      endsAt: normalizedWindow.endsAt,
      state,
    },
    items: draft.items.map((item) => ({
      id: item.id,
      productName: item.batch.product.name,
      category: item.batch.product.category,
      unit: item.batch.product.unit,
      originalPrice: item.originalPrice,
      finalPrice: item.finalPrice,
      discountPct: item.discountPct,
      initialQty: item.qty,
      stockLeft: item.stockLeft,
      daysToExpiry: item.daysToExpiry,
    })),
  });
}
