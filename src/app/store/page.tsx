import { prisma } from "@/lib/db";
import { sessionState, wibDateKey } from "@/lib/wib";
import { StoreClient } from "@/components/StoreClient";

export const dynamic = "force-dynamic";

export default async function StorePage() {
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

  const initialSession = draft
    ? {
        draftId: draft.id,
        promoDate: draft.promoDate,
        releaseAt: draft.releaseAt.toISOString(),
        endsAt: draft.endsAt.toISOString(),
        state: sessionState(now, { releaseAt: draft.releaseAt, endsAt: draft.endsAt }),
      }
    : null;

  const initialItems = draft
    ? draft.items.map((item) => ({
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
      }))
    : [];

  return <StoreClient initialSession={initialSession} initialItems={initialItems} />;
}
