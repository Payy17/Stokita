import { NextResponse } from "next/server";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";
import { formatRupiah } from "@/lib/format";
import { daysToExpiry } from "@/lib/wib";

export interface NotificationEntry {
  id: string;
  kind: "order" | "stock" | "reminder" | "draft";
  title: string;
  detail: string;
  createdAt: string;
}

export async function GET() {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  const now = new Date();
  const [orders, audits, batches] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { items: true },
    }),
    prisma.auditLog.findMany({
      where: {
        action: {
          in: [
            "STOCK_IN",
            "STOCK_OUT",
            "INVENTORY_CLEARED",
            "DAILY_SCAN_COMPLETED",
            "DRAFT_SUBMITTED_TO_BOSS",
            "DRAFT_RESET",
            "BOSS_APPROVE",
            "BOSS_REVISE",
            "BOSS_REJECT",
          ],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.batch.findMany({
      where: { qty: { gt: 0 } },
      include: { product: { select: { name: true, unit: true } } },
      orderBy: { expiresAt: "asc" },
      take: 20,
    }),
  ]);

  const urgent = batches.filter((b) => daysToExpiry(b.expiresAt, now) <= 2);
  const items: NotificationEntry[] = [];

  for (const batch of urgent.slice(0, 3)) {
    const left = daysToExpiry(batch.expiresAt, now);
    items.push({
      id: `rem:${batch.id}`,
      kind: "reminder",
      title: left <= 0 ? `Kedaluwarsa hari ini: ${batch.product.name}` : `H-${left}: ${batch.product.name}`,
      detail: `Sisa ${batch.qty} ${batch.product.unit} (${batch.batchCode})`,
      createdAt: now.toISOString(),
    });
  }

  for (const order of orders) {
    items.push({
      id: `ord:${order.id}`,
      kind: "order",
      title: order.status === "PICKED_UP" ? `Order diambil: ${order.claimCode}` : `Order masuk: ${order.claimCode}`,
      detail: `${order.buyerName} · ${formatRupiah(order.total)}`,
      createdAt: order.createdAt.toISOString(),
    });
  }

  for (const audit of audits) {
    const isStock = audit.action === "STOCK_IN" || audit.action === "STOCK_OUT" || audit.action === "INVENTORY_CLEARED";
    items.push({
      id: `aud:${audit.id}`,
      kind: isStock ? "stock" : "draft",
      title:
        audit.action === "STOCK_IN"
          ? "Barang masuk gudang"
          : audit.action === "STOCK_OUT"
            ? "Barang keluar / penyesuaian stok"
            : audit.action === "INVENTORY_CLEARED"
              ? "Katalog produk dikosongkan"
              : audit.action === "DRAFT_RESET"
                ? "Draf harian direset"
                : audit.action === "DAILY_SCAN_COMPLETED"
                  ? "Pindai AI selesai"
                  : audit.action,
      detail: audit.note || audit.entityId,
      createdAt: audit.createdAt.toISOString(),
    });
  }

  items.sort((a, b) => {
    if (a.kind === "reminder" && b.kind !== "reminder") return -1;
    if (b.kind === "reminder" && a.kind !== "reminder") return 1;
    return b.createdAt.localeCompare(a.createdAt);
  });

  return NextResponse.json({
    urgentCount: urgent.length,
    orderCount: orders.filter((o) => o.status === "CLAIMED").length,
    items: items.slice(0, 12),
  });
}
