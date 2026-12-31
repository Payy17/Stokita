import { prisma } from "@/lib/db";
import { APPROVAL_LABELS, CATEGORY_LABELS } from "@/lib/format";
import { computeSummary, evaluateBatch } from "@/lib/pricing";
import { daysToExpiry, formatWibDateTime, NO_EXPIRY_DAYS } from "@/lib/wib";
import { DashboardClient, type DashboardBatchRow } from "@/components/DashboardClient";

function statusText(daysLeft: number): string {
  if (daysLeft >= NO_EXPIRY_DAYS) return "Overstock";
  if (daysLeft <= 0) return "Hari terakhir";
  if (daysLeft <= 3) return "Mendesak";
  if (daysLeft <= 7) return "Segera habiskan";
  if (daysLeft <= 14) return "Mulai promo";
  return "Normal";
}

export default async function DashboardPage() {
  const now = new Date();
  const [products, latestDraft, activeApprovedDraft, orders, pendingBossCount] = await Promise.all([
    prisma.product.findMany({
      include: { batches: { where: { qty: { gt: 0 } }, orderBy: { expiresAt: "asc" } } },
    }),
    prisma.promoDraft.findFirst({
      orderBy: { createdAt: "desc" },
      include: { items: true },
    }),
    prisma.promoDraft.findFirst({
      where: { status: "APPROVED" },
      orderBy: { decidedAt: "desc" },
      include: { items: { where: { selected: true, stockLeft: { gt: 0 } } } },
    }),
    prisma.order.findMany({
      select: { status: true, total: true },
    }),
    prisma.promoDraft.count({
      where: { status: "PENDING_BOSS" },
    }),
  ]);

  const rows: DashboardBatchRow[] = [];

  for (const product of products) {
    for (const batch of product.batches) {
      const daysLeft = daysToExpiry(batch.expiresAt, now);
      const isNoExpiry = daysLeft >= NO_EXPIRY_DAYS;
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

      const discountPct = !isNoExpiry && daysLeft <= 14 ? evaluation.discountPct : 0;
      const promoPrice = discountPct > 0 ? evaluation.finalPrice : product.basePrice;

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

  const activeOrders = orders.filter((o) => o.status === "CLAIMED" || o.status === "PICKED_UP");
  const pickedUpOrders = orders.filter((o) => o.status === "PICKED_UP");
  const savedValueRp = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const redeemedValueRp = pickedUpOrders.reduce((sum, o) => sum + o.total, 0);
  const redemptionRatePct =
    activeOrders.length > 0 ? Math.round((pickedUpOrders.length / activeOrders.length) * 100) : 0;

  const activeSavedSkuCount = activeApprovedDraft ? activeApprovedDraft.items.length : 0;
  const activeSavedUnits = activeApprovedDraft
    ? activeApprovedDraft.items.reduce((sum, item) => sum + item.stockLeft, 0)
    : 0;

  const summary = latestDraft
    ? computeSummary(latestDraft.items)
    : { writeOffAvoided: 0, totalHppExposure: 0, saveRate: 0, hasBelowHpp: false };

  return (
    <DashboardClient
      data={{
        statusLabel: latestDraft ? APPROVAL_LABELS[latestDraft.status] : null,
        sessionText: latestDraft
          ? `Draf terbaru: ${APPROVAL_LABELS[latestDraft.status]} · Sesi ${formatWibDateTime(latestDraft.releaseAt)} – ${formatWibDateTime(latestDraft.endsAt)}`
          : "Jalankan pindai harian di Aturan Diskon untuk menyiapkan sesi promo.",
        savedValueRp,
        redeemedValueRp,
        projectedWriteOffAvoided: summary.writeOffAvoided,
        activeSavedSkuCount,
        activeSavedUnits,
        redemptionRatePct,
        pickedUpCount: pickedUpOrders.length,
        totalClaimsCount: activeOrders.length,
        pendingBossCount,
        rows,
      }}
    />
  );
}
