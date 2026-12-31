import { prisma } from "@/lib/db";
import { APPROVAL_LABELS, CATEGORY_LABELS } from "@/lib/format";
import { computeSummary, evaluateBatch } from "@/lib/pricing";
import { daysToExpiry, formatWibDateTime, NO_EXPIRY_DAYS } from "@/lib/wib";
import { DashboardClient, type DashboardBatchRow } from "@/components/DashboardClient";
import type { Category } from "@prisma/client";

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
      include: {
        items: {
          where: { selected: true, stockLeft: { gt: 0 } },
          include: { batch: { include: { product: true } } },
        },
      },
    }),
    prisma.order.findMany({
      select: { status: true, total: true },
    }),
    prisma.promoDraft.count({
      where: { status: "PENDING_BOSS" },
    }),
  ]);

  const rows: DashboardBatchRow[] = [];
  const categoryStatsMap = new Map<Category, { totalUnits: number; promoSkuCount: number }>();
  const allCategories: Category[] = [
    "KEBUTUHAN_HARIAN",
    "MAKANAN_KEMASAN",
    "MINUMAN_DAIRY",
    "PERAWATAN_RUMAH",
  ];
  for (const cat of allCategories) {
    categoryStatsMap.set(cat, { totalUnits: 0, promoSkuCount: 0 });
  }

  for (const product of products) {
    const stat = categoryStatsMap.get(product.category);
    for (const batch of product.batches) {
      if (stat) stat.totalUnits += batch.qty;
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

  const activeItems = activeApprovedDraft?.items || [];
  let activeNearExpiryCount = 0;
  let activeOverstockCount = 0;
  let marginSafeCount = 0;
  let marginBelowHppCount = 0;

  for (const item of activeItems) {
    const stat = categoryStatsMap.get(item.batch.product.category);
    if (stat) stat.promoSkuCount += 1;
    if (item.daysToExpiry >= NO_EXPIRY_DAYS) activeOverstockCount += 1;
    else activeNearExpiryCount += 1;

    if (item.finalPrice < item.hppUnit) marginBelowHppCount += 1;
    else marginSafeCount += 1;
  }

  const categoryDistribution = allCategories.map((cat) => {
    const stat = categoryStatsMap.get(cat) || { totalUnits: 0, promoSkuCount: 0 };
    return {
      key: cat,
      label: CATEGORY_LABELS[cat],
      totalUnits: stat.totalUnits,
      promoSkuCount: stat.promoSkuCount,
    };
  });

  const activeOrders = orders.filter((o) => o.status === "CLAIMED" || o.status === "PICKED_UP");
  const pickedUpOrders = orders.filter((o) => o.status === "PICKED_UP");
  const savedValueRp = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const redeemedValueRp = pickedUpOrders.reduce((sum, o) => sum + o.total, 0);
  const redemptionRatePct =
    activeOrders.length > 0 ? Math.round((pickedUpOrders.length / activeOrders.length) * 100) : 0;

  const activeSavedSkuCount = activeItems.length;
  const activeSavedUnits = activeItems.reduce((sum, item) => sum + item.stockLeft, 0);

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
        activeNearExpiryCount,
        activeOverstockCount,
        redemptionRatePct,
        pickedUpCount: pickedUpOrders.length,
        totalClaimsCount: activeOrders.length,
        pendingBossCount,
        categoryDistribution,
        marginSafeCount,
        marginBelowHppCount,
        rows,
      }}
    />
  );
}
