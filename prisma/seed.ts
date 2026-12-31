import { PrismaClient, Category } from "@prisma/client";
import { createHash, randomBytes, scryptSync } from "node:crypto";
import { TZDate } from "@date-fns/tz";
import { addDays } from "date-fns";

const prisma = new PrismaClient();
const WIB = "Asia/Jakarta";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function expiryAtWib(daysFromToday: number): Date {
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
    endsAt: new Date(new TZDate(y, m - 1, d, 23, 59, 0, WIB).getTime()),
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
  batches: Array<{ code: string; qty: number; offsetDays: number }>;
}> = [
  { sku: "BK-001", name: "Croissant Butter Lokal", category: "MAKANAN_KEMASAN", unit: "pcs", basePrice: 22000, hpp: 11000, unitsSold7d: 40, batches: [{ code: "CB-DEMO1", qty: 18, offsetDays: 0 }] },
  { sku: "BK-002", name: "Roti Tawar Gandum 10 Lembar", category: "MAKANAN_KEMASAN", unit: "bungkus", basePrice: 20000, hpp: 10500, unitsSold7d: 35, batches: [{ code: "RG-DEMO1", qty: 20, offsetDays: 1 }] },
  { sku: "BK-003", name: "Pain au Chocolat Kemasan", category: "MAKANAN_KEMASAN", unit: "pcs", basePrice: 25000, hpp: 12500, unitsSold7d: 28, batches: [{ code: "PC-DEMO1", qty: 14, offsetDays: 2 }] },
  { sku: "BK-004", name: "Bolu Kukus Pandan Box", category: "MAKANAN_KEMASAN", unit: "box", basePrice: 28000, hpp: 14000, unitsSold7d: 22, batches: [{ code: "BP-DEMO1", qty: 15, offsetDays: 3 }] },
  { sku: "BK-005", name: "Sourdough Country Loaf", category: "MAKANAN_KEMASAN", unit: "loaf", basePrice: 45000, hpp: 22000, unitsSold7d: 14, batches: [{ code: "SD-DEMO1", qty: 10, offsetDays: 3 }] },
  { sku: "BK-006", name: "Brioche Cinnamon Roll", category: "MAKANAN_KEMASAN", unit: "pcs", basePrice: 18000, hpp: 9000, unitsSold7d: 26, batches: [{ code: "BR-DEMO1", qty: 18, offsetDays: 7 }] },
  { sku: "BK-007", name: "Cookies Choco Chip Jar 200g", category: "MAKANAN_KEMASAN", unit: "jar", basePrice: 36000, hpp: 19000, unitsSold7d: 12, batches: [{ code: "CC-DEMO1", qty: 16, offsetDays: 14 }] },
  { sku: "MD-001", name: "Susu Segar Pasteurisasi 1L", category: "MINUMAN_DAIRY", unit: "botol", basePrice: 28000, hpp: 17000, unitsSold7d: 32, batches: [{ code: "SS-DEMO1", qty: 16, offsetDays: 1 }] },
  { sku: "MD-002", name: "Cold Brew Arabika 250ml", category: "MINUMAN_DAIRY", unit: "botol", basePrice: 26000, hpp: 13000, unitsSold7d: 25, batches: [{ code: "CA-DEMO1", qty: 18, offsetDays: 3 }] },
  { sku: "MD-003", name: "Yogurt Drink Berry 250ml", category: "MINUMAN_DAIRY", unit: "botol", basePrice: 14000, hpp: 7500, unitsSold7d: 30, batches: [{ code: "YB-DEMO1", qty: 24, offsetDays: 2 }] },
  { sku: "MD-004", name: "Susu UHT Full Cream 1L", category: "MINUMAN_DAIRY", unit: "kotak", basePrice: 22000, hpp: 15500, unitsSold7d: 20, batches: [{ code: "SU-DEMO1", qty: 20, offsetDays: 7 }] },
  { sku: "KH-001", name: "Cream Cheese Bakery 250g", category: "KEBUTUHAN_HARIAN", unit: "pack", basePrice: 54000, hpp: 32000, unitsSold7d: 8, batches: [{ code: "CR-DEMO1", qty: 12, offsetDays: 7 }] },
  { sku: "KH-002", name: "Unsalted Butter Block 250g", category: "KEBUTUHAN_HARIAN", unit: "block", basePrice: 48000, hpp: 29000, unitsSold7d: 10, batches: [{ code: "UB-DEMO1", qty: 14, offsetDays: 14 }] },
  { sku: "KH-003", name: "Telur Ayam Negeri 10 Butir", category: "KEBUTUHAN_HARIAN", unit: "pack", basePrice: 29000, hpp: 21500, unitsSold7d: 28, batches: [{ code: "TL-DEMO1", qty: 20, offsetDays: 3 }] },
];

const FEATURED_PROMO_CODES: Array<{ code: string; discountPct: number; reason: string }> = [
  { code: "CB-DEMO1", discountPct: 50, reason: "H-0 bakery kritis: paket hemat croissant segar untuk sarapan hari ini." },
  { code: "RG-DEMO1", discountPct: 45, reason: "H-1 roti tawar gandum: diskon cepat agar terserap sebelum kedaluwarsa." },
  { code: "SS-DEMO1", discountPct: 40, reason: "H-1 susu pasteurisasi: serasi dipasangkan dengan roti dan croissant." },
  { code: "PC-DEMO1", discountPct: 40, reason: "H-2 pastry cokelat lokal: promosi bundel kopi dan pastry sejenis." },
  { code: "BP-DEMO1", discountPct: 35, reason: "H-3 bolu kukus pandan UMKM: dorong perputaran etalase sore." },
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

  const batchMap = new Map<string, { id: string; qty: number; basePrice: number; hpp: number; offsetDays: number }>();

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
  const lockKey = `scan:demo-${promoDate}`;
  const existingScan = await prisma.scanRun.findUnique({ where: { lockKey } });

  if (!existingScan) {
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
        daysToExpiry: b.offsetDays,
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

    const rawToken = randomBytes(24).toString("base64url");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    await prisma.bossToken.create({
      data: {
        draftId: draft.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const reviewUrl = `${appUrl}/boss-review?token=${encodeURIComponent(rawToken)}`;
    const html = `<!doctype html><html lang="id"><body style="margin:0;padding:24px;background:#f4f5f3;font-family:sans-serif;color:#17201f;"><div style="max-width:540px;margin:0 auto;background:#fff;border:1px solid #dcdcd6;border-radius:12px;overflow:hidden;"><div style="background:#0b6b66;color:#fff;padding:20px;"><h1 style="margin:0;font-size:18px;">Stokita v3.0 — Simulasi Review Bos</h1><p style="margin:6px 0 0;font-size:13px;">Promo ${promoDate} (${promoItemsData.length} SKU aktif)</p></div><div style="padding:20px;"><p style="font-size:14px;">Draf flash sale demo siap ditinjau oleh bos tanpa perlu akses Gmail asli.</p><a href="${reviewUrl}" style="display:inline-block;background:#ffc94a;color:#17201f;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:8px;margin-top:8px;">Buka Halaman Review Bos</a></div></div></body></html>`;

    await prisma.emailLog.create({
      data: {
        draftId: draft.id,
        to: process.env.BOSS_EMAIL || "bos@stokita.demo",
        subject: `[Stokita Demo] Review Promo ${promoDate} (${promoItemsData.length} SKU)`,
        html,
        status: "SUCCESS",
      },
    });
  }

  console.log(`Seed demo selesai: ${CATALOG.length} produk, 5 promo aktif, akun ${staffEmail}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
