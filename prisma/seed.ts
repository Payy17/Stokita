import { PrismaClient, Category } from "@prisma/client";
import { createHash, randomBytes, scryptSync } from "node:crypto";
import { TZDate } from "@date-fns/tz";
import { addDays } from "date-fns";

const prisma = new PrismaClient();
const WIB = "Asia/Jakarta";
const NO_EXPIRY_DAYS = 999;

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function expiryAtWib(daysFromToday: number | null): Date | null {
  if (daysFromToday === null) return null;
  const now = new TZDate(Date.now(), WIB);
  const target = addDays(new TZDate(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 0, WIB), daysFromToday);
  return new Date(target.getTime());
}

function wibDateStr(now: Date): string {
  const z = new TZDate(now.getTime(), WIB);
  const y = z.getFullYear();
  const m = String(z.getMonth() + 1).padStart(2, "0");
  const d = String(z.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function demoSessionWindow(promoDate: string): { releaseAt: Date; endsAt: Date } {
  const [y, m, d] = promoDate.split("-").map(Number);
  return {
    releaseAt: new Date(new TZDate(y, m - 1, d, 0, 0, 0, WIB).getTime()),
    endsAt: new Date(new TZDate(y, m - 1, d, 23, 59, 59, WIB).getTime()),
  };
}

function roundTo500(v: number): number {
  return Math.max(500, Math.round(v / 500) * 500);
}

const CATALOG: Array<{
  sku: string;
  name: string;
  category: Category;
  unit: string;
  basePrice: number;
  hpp: number;
  unitsSold7d: number;
  batches: Array<{ code: string; qty: number; offsetDays: number | null }>;
}> = [
  { sku: "KH-001", name: "Minyak Goreng Pouch 1L", category: "KEBUTUHAN_HARIAN", unit: "pouch", basePrice: 21500, hpp: 15500, unitsSold7d: 38, batches: [{ code: "MG-RTL01", qty: 24, offsetDays: 21 }] },
  { sku: "KH-002", name: "Beras Pandan Wangi 5kg", category: "KEBUTUHAN_HARIAN", unit: "karung", basePrice: 78000, hpp: 61000, unitsSold7d: 14, batches: [{ code: "BP-RTL02", qty: 18, offsetDays: 45 }] },
  { sku: "KH-003", name: "Kopi Bubuk Robusta 200g", category: "KEBUTUHAN_HARIAN", unit: "pack", basePrice: 26000, hpp: 16500, unitsSold7d: 11, batches: [{ code: "KB-RTL03", qty: 22, offsetDays: 30 }] },
  { sku: "KH-004", name: "Gula Pasir Kristal 1kg", category: "KEBUTUHAN_HARIAN", unit: "pack", basePrice: 18500, hpp: 14000, unitsSold7d: 34, batches: [{ code: "GP-RTL04", qty: 30, offsetDays: 90 }] },

  { sku: "MK-001", name: "Biskuit Mentega Kaleng 350g", category: "MAKANAN_KEMASAN", unit: "kaleng", basePrice: 44000, hpp: 26000, unitsSold7d: 9, batches: [{ code: "BK-RTL05", qty: 16, offsetDays: 14 }] },
  { sku: "MK-002", name: "Sereal Jagung Madu 300g", category: "MAKANAN_KEMASAN", unit: "box", basePrice: 36000, hpp: 22000, unitsSold7d: 10, batches: [{ code: "SJ-RTL06", qty: 20, offsetDays: 18 }] },
  { sku: "MK-003", name: "Mie Instan Kuah Pack 5", category: "MAKANAN_KEMASAN", unit: "pack", basePrice: 17500, hpp: 12000, unitsSold7d: 42, batches: [{ code: "MI-RTL07", qty: 28, offsetDays: 25 }] },
  { sku: "MK-004", name: "Kacang Panggang Gurih 250g", category: "MAKANAN_KEMASAN", unit: "toples", basePrice: 32000, hpp: 19000, unitsSold7d: 8, batches: [{ code: "KP-RTL08", qty: 15, offsetDays: 35 }] },

  { sku: "MD-001", name: "Susu UHT Full Cream 1L", category: "MINUMAN_DAIRY", unit: "kotak", basePrice: 22000, hpp: 15000, unitsSold7d: 36, batches: [{ code: "SU-RTL09", qty: 26, offsetDays: 7 }] },
  { sku: "MD-002", name: "Teh Melati Botol 450ml (Isi 4)", category: "MINUMAN_DAIRY", unit: "pack", basePrice: 24000, hpp: 14500, unitsSold7d: 24, batches: [{ code: "TM-RTL10", qty: 20, offsetDays: 14 }] },
  { sku: "MD-003", name: "Yogurt Drink Berry 250ml", category: "MINUMAN_DAIRY", unit: "botol", basePrice: 14000, hpp: 8000, unitsSold7d: 29, batches: [{ code: "YD-RTL11", qty: 22, offsetDays: 4 }] },
  { sku: "MD-004", name: "Minuman Cokelat Malt 240ml", category: "MINUMAN_DAIRY", unit: "botol", basePrice: 13500, hpp: 8000, unitsSold7d: 19, batches: [{ code: "CM-RTL12", qty: 24, offsetDays: 21 }] },

  { sku: "PR-001", name: "Deterjen Cair Konsentrat 800ml", category: "PERAWATAN_RUMAH", unit: "pouch", basePrice: 28000, hpp: 17000, unitsSold7d: 12, batches: [{ code: "DC-RTL13", qty: 25, offsetDays: null }] },
  { sku: "PR-002", name: "Sabun Cuci Piring Jeruk 750ml", category: "PERAWATAN_RUMAH", unit: "pouch", basePrice: 19500, hpp: 12000, unitsSold7d: 16, batches: [{ code: "SC-RTL14", qty: 28, offsetDays: null }] },
  { sku: "PR-003", name: "Tisu Wajah 2-Ply 250 Sheet", category: "PERAWATAN_RUMAH", unit: "pack", basePrice: 16000, hpp: 9500, unitsSold7d: 15, batches: [{ code: "TW-RTL15", qty: 32, offsetDays: null }] },
  { sku: "PR-004", name: "Pembersih Lantai Pine 780ml", category: "PERAWATAN_RUMAH", unit: "pouch", basePrice: 22000, hpp: 13500, unitsSold7d: 9, batches: [{ code: "PL-RTL16", qty: 20, offsetDays: null }] },
];

const FEATURED_PROMO_CODES: Array<{ code: string; discountPct: number; reason: string }> = [
  { code: "YD-RTL11", discountPct: 45, reason: "Sisa 4 hari simpan: percepat rotasi rak dingin dengan potongan 45%." },
  { code: "BK-RTL05", discountPct: 40, reason: "Slow-moving 14 hari simpan: pangkas harga agar stok biskuit cepat terserap." },
  { code: "SU-RTL09", discountPct: 35, reason: "Sisa 7 hari simpan: susu UHT favorit harian untuk mempercepat arus kas." },
  { code: "DC-RTL13", discountPct: 35, reason: "Overstock perawatan rumah: diskon stok berlebih untuk ruang rak baru." },
  { code: "SJ-RTL06", discountPct: 30, reason: "Slow-moving sereal kemasan: dorong transaksi paket sarapan keluarga." },
  { code: "MG-RTL01", discountPct: 25, reason: "Overstock minyak goreng 1L: harga hemat untuk menarik kunjungan toko." },
  { code: "SC-RTL14", discountPct: 30, reason: "Overstock sabun cuci piring: perputaran cepat tanpa masa kedaluwarsa." },
  { code: "KB-RTL03", discountPct: 30, reason: "Slow-moving kopi bubuk kemasan: kurangi penumpukan rak sembako." },
];

async function main() {
  const staffEmail = (process.env.STAFF_EMAIL || "staf@stokita.demo").toLowerCase();
  const staffPassword = process.env.STAFF_PASSWORD || "StokitaDemo2026!";
  const vercelUrl = process.env.VERCEL_URL?.trim();
  const fallbackUrl = vercelUrl ? `https://${vercelUrl.replace(/^https?:\/\//, "")}` : "http://localhost:3000";
  const appUrl = (process.env.APP_URL?.trim() || fallbackUrl).replace(/\/$/, "");

  await prisma.staffUser.upsert({
    where: { email: staffEmail },
    update: { name: "Staf Gudang Demo", passwordHash: hashPassword(staffPassword) },
    create: {
      email: staffEmail,
      name: "Staf Gudang Demo",
      passwordHash: hashPassword(staffPassword),
    },
  });

  const validSkus = CATALOG.map((c) => c.sku);
  await prisma.product.deleteMany({ where: { sku: { notIn: validSkus } } });

  const batchMap = new Map<string, { id: string; qty: number; basePrice: number; hpp: number; offsetDays: number | null }>();

  for (const entry of CATALOG) {
    const product = await prisma.product.upsert({
      where: { sku: entry.sku },
      update: {
        name: entry.name,
        category: entry.category,
        unit: entry.unit,
        basePrice: entry.basePrice,
        hpp: entry.hpp,
        unitsSold7d: entry.unitsSold7d,
      },
      create: {
        sku: entry.sku,
        name: entry.name,
        category: entry.category,
        unit: entry.unit,
        basePrice: entry.basePrice,
        hpp: entry.hpp,
        unitsSold7d: entry.unitsSold7d,
      },
    });

    for (const batch of entry.batches) {
      const saved = await prisma.batch.upsert({
        where: { batchCode: batch.code },
        update: {
          qty: batch.qty,
          expiresAt: expiryAtWib(batch.offsetDays),
        },
        create: {
          productId: product.id,
          batchCode: batch.code,
          qty: batch.qty,
          expiresAt: expiryAtWib(batch.offsetDays),
        },
      });
      batchMap.set(batch.code, {
        id: saved.id,
        qty: batch.qty,
        basePrice: entry.basePrice,
        hpp: entry.hpp,
        offsetDays: batch.offsetDays,
      });
    }
  }

  const now = new Date();
  const promoDate = wibDateStr(now);
  const lockKey = `scan:retail-${promoDate}`;
  const existingScan = await prisma.scanRun.findUnique({ where: { lockKey } });

  if (!existingScan) {
    await prisma.$transaction([
      prisma.bossToken.deleteMany(),
      prisma.promoItem.deleteMany(),
      prisma.promoDraft.deleteMany(),
      prisma.scanRun.deleteMany(),
    ]);

    const window = demoSessionWindow(promoDate);
    const scanRun = await prisma.scanRun.create({
      data: { lockKey, finishedAt: now, batchCount: CATALOG.length },
    });

    const promoItemsData = FEATURED_PROMO_CODES.map((entry) => {
      const b = batchMap.get(entry.code);
      if (!b) return null;
      const finalPrice = roundTo500(b.basePrice * (1 - entry.discountPct / 100));
      return {
        batchId: b.id,
        selected: true,
        qty: b.qty,
        stockLeft: b.qty,
        originalPrice: b.basePrice,
        discountPct: entry.discountPct,
        finalPrice,
        hppUnit: b.hpp,
        daysToExpiry: b.offsetDays === null ? NO_EXPIRY_DAYS : b.offsetDays,
        reason: entry.reason,
        writeOffAvoided: b.qty * b.hpp,
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);

    const draft = await prisma.promoDraft.create({
      data: {
        scanRunId: scanRun.id,
        status: "APPROVED",
        promoDate,
        releaseAt: window.releaseAt,
        endsAt: window.endsAt,
        decidedAt: now,
        items: { create: promoItemsData },
      },
    });

    const rawToken = randomBytes(24).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    await prisma.bossToken.create({
      data: {
        draftId: draft.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const reviewUrl = `${appUrl}/boss-review?token=${rawToken}`;
    const totalSaved = promoItemsData.reduce((s, i) => s + i.writeOffAvoided, 0);
    await prisma.emailLog.create({
      data: {
        to: process.env.BOSS_EMAIL || "bos@stokita.demo",
        subject: `[Stokita] Review Promo Ritel ${promoDate} (${promoItemsData.length} SKU)`,
        htmlBody: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #dce3de;border-radius:12px;">
          <h2 style="color:#066839;margin-top:0;">Permintaan Persetujuan Promo Ritel</h2>
          <p>Draf promo ritel untuk <strong>${promoDate}</strong> mencakup <strong>${promoItemsData.length} SKU</strong> di 4 kategori dengan estimasi penyelamatan modal <strong>Rp ${totalSaved.toLocaleString("id-ID")}</strong>.</p>
          <p style="margin:24px 0;"><a href="${reviewUrl}" style="background:#066839;color:#ffffff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700;">Buka Halaman Review Bos</a></p>
          <p style="font-size:12px;color:#55665e;">Tautan: ${reviewUrl}</p>
        </div>`,
        status: "SUCCESS",
        note: "Demo seed retail",
      },
    });
  }

  console.log(`Seed complete: ${CATALOG.length} retail SKUs ready (${staffEmail}).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
