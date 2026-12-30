import { prisma } from "@/lib/db";
import { APPROVAL_LABELS, CATEGORY_LABELS } from "@/lib/format";
import { computeSummary, evaluateBatch } from "@/lib/pricing";
import { daysToExpiry, formatWibDateTime } from "@/lib/wib";
import { DashboardClient, type DashboardBatchRow } from "@/components/DashboardClient";

function statusText(daysLeft: number): string {
  if (daysLeft <= 0) return "Hari terakhir";
  if (daysLeft <= 3) return "Mendesak";
  if (daysLeft <= 7) return "Segera habiskan";
  if (daysLeft <= 14) return "Mulai promo";
  return "Normal";
}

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

  const rows: DashboardBatchRow[] = [];
  let discountCount = 0;
  let expiringSoonCount = 0;
  let lowStockCount = 0;

  for (const product of products) {
    for (const batch of product.batches) {
      const daysLeft = daysToExpiry(batch.expiresAt, now);
      const evaluation = evaluateBatch({
        batchId: batch.id,
        productId: product.id,
        productName: product.name,
        qty: batch.qty,
        originalPrice: product.basePrice,
        hppUnit: product.hpp,
        unitsSold7d: product.unitsSold7d,
        daysToExpiry: daysLeft,
      });

      const discountPct = daysLeft <= 14 ? evaluation.discountPct : 0;
      const promoPrice = discountPct > 0 ? evaluation.finalPrice : product.basePrice;

      if (discountPct > 0) discountCount += 1;
      if (daysLeft <= 3) expiringSoonCount += 1;
      if (batch.qty <= 14) lowStockCount += 1;

      rows.push({
        id: batch.id,
        productName: product.name,
        category: CATEGORY_LABELS[product.category],
        batchCode: batch.batchCode,
        qty: batch.qty,
        unit: product.unit,
        daysLeft,
        basePrice: product.basePrice,
        promoPrice,
        discountPct,
        statusLabel: statusText(daysLeft),
      });
    }
  }

  rows.sort((a, b) => a.daysLeft - b.daysLeft || a.qty - b.qty);

  const summary = latestDraft
    ? computeSummary(latestDraft.items)
    : { writeOffAvoided: 0, totalHppExposure: 0, saveRate: 0, hasBelowHpp: false };

  return (
    <DashboardClient
      data={{
        statusLabel: latestDraft ? APPROVAL_LABELS[latestDraft.status] : null,
        sessionText: latestDraft
          ? `Draf terbaru: ${APPROVAL_LABELS[latestDraft.status]} · Sesi ${formatWibDateTime(latestDraft.releaseAt)} – ${formatWibDateTime(latestDraft.endsAt)}`
          : "Jalankan pindai harian di Aturan Diskon untuk menyiapkan sesi promo 16:00 WIB.",
        writeOffAvoided: summary.writeOffAvoided,
        discountCount,
        expiringSoonCount,
        lowStockCount,
        rows,
      }}
    />
  );
}
