import type { ApprovalStatus, Category, OrderStatus } from "@prisma/client";

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  return rupiahFormatter.format(Math.round(amount));
}

export const CATEGORY_LABELS: Record<Category, string> = {
  KEBUTUHAN_HARIAN: "Kebutuhan Harian",
  MAKANAN_KEMASAN: "Makanan Kemasan",
  MINUMAN_DAIRY: "Minuman & Susu",
  PERAWATAN_RUMAH: "Perawatan & Rumah",
};

export const CATEGORY_OPTIONS: Array<{ value: "ALL" | Category; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "KEBUTUHAN_HARIAN", label: "Kebutuhan Harian" },
  { value: "MAKANAN_KEMASAN", label: "Makanan Kemasan" },
  { value: "MINUMAN_DAIRY", label: "Minuman & Susu" },
  { value: "PERAWATAN_RUMAH", label: "Perawatan & Rumah" },
];

export const APPROVAL_LABELS: Record<ApprovalStatus, string> = {
  DRAFT: "Draf",
  PENDING_BOSS: "Menunggu Bos",
  APPROVED: "Disetujui",
  REVISION_REQUESTED: "Perlu Revisi",
  REJECTED: "Ditolak",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  CLAIMED: "Menunggu Diambil",
  PICKED_UP: "Sudah Diambil",
  EXPIRED: "Kedaluwarsa",
};
