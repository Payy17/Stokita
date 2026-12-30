import { buildPromoShareText } from "@/lib/broadcast";
import { prisma } from "@/lib/db";
import { computeSummary } from "@/lib/pricing";
import { formatWibInputTime } from "@/lib/wib";
import { ApprovalsClient, type ApprovalDraftData } from "@/components/ApprovalsClient";

export default async function ApprovalsPage() {
  const latest = await prisma.promoDraft.findFirst({
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        include: { batch: { include: { product: true } } },
        orderBy: [{ daysToExpiry: "asc" }, { writeOffAvoided: "desc" }],
      },
    },
  });

  let initialDraft: ApprovalDraftData | null = null;
  if (latest) {
    const shareText = buildPromoShareText({
      draftId: latest.id,
      promoDate: latest.promoDate,
      releaseAt: latest.releaseAt,
      endsAt: latest.endsAt,
      items: latest.items
        .filter((item) => item.selected)
        .map((item) => ({
          productName: item.batch.product.name,
          discountPct: item.discountPct,
          stockLeft: item.stockLeft,
          finalPrice: item.finalPrice,
        })),
    });

    initialDraft = {
      id: latest.id,
      promoDate: latest.promoDate,
      status: latest.status,
      endsAtTime: formatWibInputTime(latest.endsAt),
      revisionNote: latest.revisionNote,
      rejectReason: latest.rejectReason,
      shareUrl: `https://wa.me/?text=${encodeURIComponent(shareText)}`,
      summary: computeSummary(latest.items),
      items: latest.items.map((item) => ({
        id: item.id,
        productName: item.batch.product.name,
        batchCode: item.batch.batchCode,
        maxQty: item.batch.qty,
        qty: item.qty,
        selected: item.selected,
        originalPrice: item.originalPrice,
        discountPct: item.discountPct,
        finalPrice: item.finalPrice,
        hppUnit: item.hppUnit,
        daysToExpiry: item.daysToExpiry,
        writeOffAvoided: item.writeOffAvoided,
      })),
    };
  }

  return <ApprovalsClient initialDraft={initialDraft} />;
}
