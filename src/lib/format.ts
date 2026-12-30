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
  MINUMAN_SUSU: "Susu & Minuman",
  MAKANAN_SNACK: "Makanan & Snack",
  SEMBAKO_DAPUR: "Sembako & Dapur",
  PERAWATAN_RUMAH: "Perawatan & Rumah",
};

export const CATEGORY_OPTIONS: Array<{ value: "ALL" | Category; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "MINUMAN_SUSU", label: "Susu & Minuman" },
  { value: "MAKANAN_SNACK", label: "Makanan & Snack" },
  { value: "SEMBAKO_DAPUR", label: "Sembako & Dapur" },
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
