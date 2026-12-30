"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CheckSquare, ChevronRight, Package, Plus, QrCode, Sparkles } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { MiniCoin3D, MiniFlame3D, StockBox3D } from "@/components/RetailArt";
import { CountUpValue } from "@/components/MotionPrimitives";

export interface DashboardData {
  statusLabel: string | null;
  sessionText: string;
  writeOffAvoided: number;
  saveRate: number;
  nearExpiryCount: number;
  restockHoldCount: number;
  urgentBatches: Array<{
    id: string;
    productName: string;
    category: string;
    batchCode: string;
    qty: number;
    daysLeft: number;
    hppValue: number;
  }>;
}

export function DashboardClient({ data }: { data: DashboardData }) {
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#059669]">Halo, Operasional</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#064e3b] tracking-tight">
            Ringkasan Hari Ini
          </h1>
        </div>
        {data.statusLabel && (
          <span className="clay-pill-mint px-3.5 py-1.5 rounded-full text-xs font-bold">
            {data.statusLabel}
          </span>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-7 clay-hero text-white rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-100">Potensi Kerugian Diselamatkan</p>
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1.5 tabular-nums">
                <CountUpValue value={data.writeOffAvoided} mode="rupiah" />
              </p>
              <p className="text-xs text-emerald-100/90 mt-1.5">{data.sessionText}</p>
            </div>
            <motion.div whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}>
              <Link
                href="/agent"
                aria-label="Jalankan Pindai Harian"
                className="w-12 h-12 rounded-2xl bg-white text-[#064e3b] flex items-center justify-center shrink-0 shadow-md"
              >
                <Plus className="w-5 h-5" />
              </Link>
            </motion.div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-white/15">
            <Link href="/agent" className="flex flex-col items-center gap-1.5 py-2.5 rounded-2xl hover:bg-white/10 transition-colors">
              <Sparkles className="w-4 h-4 text-[#fde68a]" />
              <span className="text-[11px] font-bold">Pindai AI</span>
            </Link>
            <Link href="/approvals" className="flex flex-col items-center gap-1.5 py-2.5 rounded-2xl hover:bg-white/10 transition-colors">
              <CheckSquare className="w-4 h-4 text-emerald-100" />
              <span className="text-[11px] font-bold">Approvals</span>
            </Link>
            <Link href="/pos-verify" className="flex flex-col items-center gap-1.5 py-2.5 rounded-2xl hover:bg-white/10 transition-colors">
              <QrCode className="w-4 h-4 text-emerald-100" />
              <span className="text-[11px] font-bold">POS Verify</span>
            </Link>
          </div>
        </motion.div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            whileHover={{ y: -4 }}
            className="clay-card rounded-3xl p-4 flex flex-col justify-between"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#fef3c7] flex items-center justify-center">
              <MiniCoin3D className="w-9 h-9" />
            </div>
            <div className="mt-3">
              <p className="text-[11px] font-bold text-[#374151]">Save Rate</p>
              <p className="text-2xl font-extrabold text-[#064e3b] tabular-nums">
                <CountUpValue value={data.saveRate} mode="percent" />
              </p>
              <div className="mt-2 h-2 rounded-full bg-[#ecfdf5] overflow-hidden">
                <div className="h-full rounded-full bg-[#10b981]" style={{ width: `${Math.min(100, data.saveRate)}%` }} />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.14 }}
            whileHover={{ y: -4 }}
            className="clay-card rounded-3xl p-4 flex flex-col justify-between"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#ecfdf5] flex items-center justify-center">
              <StockBox3D className="w-9 h-9" />
            </div>
            <div className="mt-3">
              <p className="text-[11px] font-bold text-[#374151]">Near-Expiry</p>
              <p className="text-2xl font-extrabold text-[#064e3b] tabular-nums">
                <CountUpValue value={data.nearExpiryCount} />
              </p>
              <p className="text-[11px] text-[#6b7280] mt-0.5">Batch &le; 7 hari</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            whileHover={{ y: -4 }}
            className="clay-card rounded-3xl p-4 col-span-2 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#ffedd5] flex items-center justify-center shrink-0">
                <MiniFlame3D className="w-9 h-9" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[#064e3b]">Restock Hold (H-21)</p>
                <p className="text-[11px] text-[#374151]">Tunda pembelian ulang SKU berlebih</p>
              </div>
            </div>
            <span className="text-2xl font-extrabold text-[#9a3412] tabular-nums">
              <CountUpValue value={data.restockHoldCount} />
            </span>
          </motion.div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Link
          href="/agent"
          className="clay-card rounded-3xl p-4 flex items-center justify-between gap-3 transition-transform hover:-translate-y-1 active:scale-[0.98]"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl clay-pill-mint flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="font-extrabold text-sm text-[#064e3b]">Pindai Harian</p>
              <p className="text-[11px] text-[#374151] hidden sm:block">Susun rekomendasi diskon</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#059669] shrink-0" />
        </Link>

        <Link
          href="/pos-verify"
          className="clay-card rounded-3xl p-4 flex items-center justify-between gap-3 transition-transform hover:-translate-y-1 active:scale-[0.98]"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl clay-pill-butter flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <p className="font-extrabold text-sm text-[#064e3b]">Verifikasi Kasir</p>
              <p className="text-[11px] text-[#374151] hidden sm:block">Cek claimCode pembeli</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#92400e] shrink-0" />
        </Link>
      </div>

      <section className="clay-card rounded-3xl overflow-hidden">
        <div className="px-5 py-4 border-b border-emerald-100 flex items-center justify-between">
          <h2 className="font-extrabold text-[#064e3b] text-sm sm:text-base">Prioritas Batch Near-Expiry</h2>
          <Link href="/inventory" className="text-xs font-bold text-[#059669] hover:underline">
            Lihat Semua
          </Link>
        </div>

        <div className="divide-y divide-emerald-50">
          {data.urgentBatches.slice(0, 8).map((batch, idx) => (
            <motion.div
              key={batch.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.28) }}
              className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#fffdf8] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[#ecfdf5] flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4 text-[#059669]" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-[#064e3b] truncate">{batch.productName}</p>
                  <p className="text-xs text-[#374151] truncate">
                    {batch.batchCode} · {batch.category} · Stok {batch.qty}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0 space-y-1">
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    batch.daysLeft <= 1
                      ? "clay-pill-peach"
                      : batch.daysLeft <= 3
                        ? "clay-pill-butter"
                        : "clay-pill-mint"
                  }`}
                >
                  H-{batch.daysLeft}
                </span>
                <p className="text-xs font-extrabold text-[#064e3b] tabular-nums">{formatRupiah(batch.hppValue)}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
