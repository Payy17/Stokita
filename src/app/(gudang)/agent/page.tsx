import { prisma } from "@/lib/db";
import { computeSummary } from "@/lib/pricing";
import { wibDateKey } from "@/lib/wib";
import { AgentClient, type AgentInitialData } from "@/components/AgentClient";

export default async function AgentPage() {
  const lockKey = `scan:${wibDateKey(new Date())}`;
  const existing = await prisma.scanRun.findUnique({
    where: { lockKey },
    include: {
      draft: {
        include: {
          items: {
            include: { batch: { include: { product: true } } },
            orderBy: [{ daysToExpiry: "asc" }, { writeOffAvoided: "desc" }],
          },
        },
      },
    },
  });

  let initial: AgentInitialData | null = null;
  if (existing?.draft) {
    const scanAudit = await prisma.auditLog.findFirst({
      where: { entityId: existing.draft.id, action: "DAILY_SCAN_COMPLETED" },
      orderBy: { createdAt: "desc" },
    });
    const source: "gemini" | "rule-engine" = scanAudit?.note?.includes("Gemini") ? "gemini" : "rule-engine";
    initial = {
      draftId: existing.draft.id,
      promoDate: existing.draft.promoDate,
      status: existing.draft.status,
      lockKey: existing.lockKey,
      source,
      batchCount: existing.batchCount,
      summary: computeSummary(existing.draft.items),
      items: existing.draft.items.map((item) => ({
        id: item.id,
        batchId: item.batchId,
        batchCode: item.batch.batchCode,
        productName: item.batch.product.name,
        sku: item.batch.product.sku,
        category: item.batch.product.category,
        unit: item.batch.product.unit,
        selected: item.selected,
        qty: item.qty,
        originalPrice: item.originalPrice,
        discountPct: item.discountPct,
        finalPrice: item.finalPrice,
        hppUnit: item.hppUnit,
        daysToExpiry: item.daysToExpiry,
        reason: item.reason,
        writeOffAvoided: item.writeOffAvoided,
        belowHpp: item.finalPrice < item.hppUnit,
      })),
    };
  }

  return <AgentClient initial={initial} />;
}
