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
  ROTI_PASTRY: "Roti & Pastry",
  MINUMAN: "Minuman",
  KUE_BASAH: "Kue Basah",
  BAHAN_MASAK: "Bahan Masak",
};

export const CATEGORY_OPTIONS: Array<{ value: "ALL" | Category; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "ROTI_PASTRY", label: "Roti & Pastry" },
  { value: "MINUMAN", label: "Minuman" },
  { value: "KUE_BASAH", label: "Kue Basah" },
  { value: "BAHAN_MASAK", label: "Bahan Masak" },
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
