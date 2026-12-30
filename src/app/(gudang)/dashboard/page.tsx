import { prisma } from "@/lib/db";
import { APPROVAL_LABELS, CATEGORY_LABELS } from "@/lib/format";
import { computeSummary, isRestockHold } from "@/lib/pricing";
import { daysToExpiry, formatWibDateTime } from "@/lib/wib";
import { DashboardClient } from "@/components/DashboardClient";

export default async function DashboardPage() {
  const now = new Date();
  const [products, latestDraft] = await Promise.all([
    prisma.product.findMany({
      include: { batches: { where: { qty: { gt: 0 } }, orderBy: { expiresAt: "asc" } } },
    }),
    prisma.promoDraft.findFirst({
      orderBy: { createdAt: "desc" },
      include: { items: true },
    }),
  ]);

  let nearExpiryCount = 0;
  let restockHoldCount = 0;
  const urgentBatches: Array<{
    id: string;
    productName: string;
    category: string;
    batchCode: string;
    qty: number;
    daysLeft: number;
    hppValue: number;
  }> = [];

  for (const product of products) {
    let qtyWithin21 = 0;
    for (const batch of product.batches) {
      const daysLeft = daysToExpiry(batch.expiresAt, now);
      if (daysLeft <= 21) qtyWithin21 += batch.qty;
      if (daysLeft <= 7) {
        nearExpiryCount += 1;
        urgentBatches.push({
          id: batch.id,
          productName: product.name,
          category: CATEGORY_LABELS[product.category],
          batchCode: batch.batchCode,
          qty: batch.qty,
          daysLeft,
          hppValue: batch.qty * product.hpp,
        });
      }
    }
    if (isRestockHold(qtyWithin21, product.unitsSold7d)) {
      restockHoldCount += 1;
    }
  }

  urgentBatches.sort((a, b) => a.daysLeft - b.daysLeft || b.hppValue - a.hppValue);

  const summary = latestDraft
    ? computeSummary(latestDraft.items)
    : { writeOffAvoided: 0, totalHppExposure: 0, saveRate: 0, hasBelowHpp: false };

  return (
    <DashboardClient
      data={{
        statusLabel: latestDraft ? APPROVAL_LABELS[latestDraft.status] : null,
        sessionText: latestDraft
          ? `Sesi ${formatWibDateTime(latestDraft.releaseAt)} – ${formatWibDateTime(latestDraft.endsAt)}`
          : "Jalankan pindai harian untuk menghitung proyeksi penyelamatan.",
        writeOffAvoided: summary.writeOffAvoided,
        saveRate: summary.saveRate,
        nearExpiryCount,
        restockHoldCount,
        urgentBatches,
      }}
    />
  );
}
