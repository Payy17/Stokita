import { PrismaClient, Category } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";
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
  { sku: "KH-001", name: "Minyak Goreng Pouch 2L", category: "KEBUTUHAN_HARIAN", unit: "pouch", basePrice: 38000, hpp: 31000, unitsSold7d: 16, batches: [{ code: "MG-2612A", qty: 24, offsetDays: 28 }] },
  { sku: "KH-002", name: "Beras Pandan Wangi 5kg", category: "KEBUTUHAN_HARIAN", unit: "sak", basePrice: 78000, hpp: 66000, unitsSold7d: 9, batches: [{ code: "BR-2612A", qty: 14, offsetDays: 45 }] },
  { sku: "KH-003", name: "Gula Pasir Kristal 1kg", category: "KEBUTUHAN_HARIAN", unit: "pack", basePrice: 18500, hpp: 15000, unitsSold7d: 22, batches: [{ code: "GP-2612A", qty: 20, offsetDays: 14 }] },
  { sku: "KH-004", name: "Kecap Manis Botol 520ml", category: "KEBUTUHAN_HARIAN", unit: "botol", basePrice: 24000, hpp: 17500, unitsSold7d: 10, batches: [{ code: "KM-2612A", qty: 18, offsetDays: 6 }] },
  { sku: "KH-005", name: "Telur Ayam Negeri 10 Butir", category: "KEBUTUHAN_HARIAN", unit: "pack", basePrice: 29000, hpp: 22000, unitsSold7d: 28, batches: [{ code: "TL-2612A", qty: 20, offsetDays: 2 }] },
  { sku: "MK-001", name: "Roti Tawar Kupas 10 Lembar", category: "MAKANAN_KEMASAN", unit: "bungkus", basePrice: 17000, hpp: 11000, unitsSold7d: 40, batches: [{ code: "RT-2612A", qty: 22, offsetDays: 1 }] },
  { sku: "MK-002", name: "Biskuit Cokelat Kaleng 280g", category: "MAKANAN_KEMASAN", unit: "kaleng", basePrice: 36000, hpp: 24000, unitsSold7d: 12, batches: [{ code: "BC-2612A", qty: 16, offsetDays: 5 }] },
  { sku: "MK-003", name: "Keripik Kentang Rumput Laut 68g", category: "MAKANAN_KEMASAN", unit: "bungkus", basePrice: 14000, hpp: 8500, unitsSold7d: 32, batches: [{ code: "KK-2612A", qty: 26, offsetDays: 7 }] },
  { sku: "MK-004", name: "Sereal Gandum Madu 300g", category: "MAKANAN_KEMASAN", unit: "kotak", basePrice: 42000, hpp: 29000, unitsSold7d: 7, batches: [{ code: "SG-2612A", qty: 15, offsetDays: 12 }] },
  { sku: "MK-005", name: "Sosis Ayam Kemasan 3pcs", category: "MAKANAN_KEMASAN", unit: "pack", basePrice: 21000, hpp: 13500, unitsSold7d: 24, batches: [{ code: "SA-2612A", qty: 18, offsetDays: 2 }] },
  { sku: "MD-001", name: "Susu Segar Pasteurisasi 1L", category: "MINUMAN_DAIRY", unit: "botol", basePrice: 28000, hpp: 19000, unitsSold7d: 35, batches: [{ code: "MS-2612A", qty: 16, offsetDays: 0 }, { code: "MS-2612B", qty: 14, offsetDays: 3 }] },
  { sku: "MD-002", name: "Yogurt Drink Strawberry 250ml", category: "MINUMAN_DAIRY", unit: "botol", basePrice: 12000, hpp: 7500, unitsSold7d: 28, batches: [{ code: "YG-2612A", qty: 24, offsetDays: 1 }] },
  { sku: "MD-003", name: "Susu UHT Full Cream 1L", category: "MINUMAN_DAIRY", unit: "kotak", basePrice: 22000, hpp: 15500, unitsSold7d: 21, batches: [{ code: "SU-2612A", qty: 20, offsetDays: 6 }] },
  { sku: "MD-004", name: "Teh Hijau Botol 500ml", category: "MINUMAN_DAIRY", unit: "botol", basePrice: 9000, hpp: 5500, unitsSold7d: 36, batches: [{ code: "TH-2612A", qty: 30, offsetDays: 4 }] },
  { sku: "PR-001", name: "Sabun Mandi Cair Refill 450ml", category: "PERAWATAN_RUMAH", unit: "pouch", basePrice: 28000, hpp: 19500, unitsSold7d: 8, batches: [{ code: "SM-2612A", qty: 18, offsetDays: 6 }] },
  { sku: "PR-002", name: "Deterjen Cair Konsentrat 750ml", category: "PERAWATAN_RUMAH", unit: "pouch", basePrice: 24000, hpp: 16500, unitsSold7d: 9, batches: [{ code: "DT-2612A", qty: 15, offsetDays: 21 }] },
  { sku: "PR-003", name: "Pelembap Wajah SPF 30 50ml", category: "PERAWATAN_RUMAH", unit: "tube", basePrice: 45000, hpp: 30000, unitsSold7d: 4, batches: [{ code: "PW-2612A", qty: 12, offsetDays: 7 }] },
  { sku: "PR-004", name: "Pasta Gigi Herbal 190g", category: "PERAWATAN_RUMAH", unit: "tube", basePrice: 19000, hpp: 13000, unitsSold7d: 11, batches: [{ code: "PG-2612A", qty: 20, offsetDays: 30 }] },
];

async function main() {
  const staffEmail = (process.env.STAFF_EMAIL || "staf@stokita.demo").toLowerCase();
  const staffPassword = process.env.STAFF_PASSWORD || "StokitaDemo2026!";

  await prisma.staffUser.upsert({
    where: { email: staffEmail },
    update: { name: "Staf Gudang Demo", passwordHash: hashPassword(staffPassword) },
    create: {
      email: staffEmail,
      name: "Staf Gudang Demo",
      passwordHash: hashPassword(staffPassword),
    },
  });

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
      await prisma.batch.upsert({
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
    }
  }

  console.log(`Seed selesai: ${CATALOG.length} produk dan akun staf (${staffEmail})`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
