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
  { sku: "RP-001", name: "Croissant Butter Premium", category: "ROTI_PASTRY", unit: "pcs", basePrice: 22000, hpp: 11000, unitsSold7d: 42, batches: [{ code: "CB-2612A", qty: 18, offsetDays: 0 }, { code: "CB-2612B", qty: 14, offsetDays: 2 }] },
  { sku: "RP-002", name: "Pain au Chocolat", category: "ROTI_PASTRY", unit: "pcs", basePrice: 25000, hpp: 13000, unitsSold7d: 35, batches: [{ code: "PC-2612A", qty: 15, offsetDays: 1 }] },
  { sku: "RP-003", name: "Sourdough Country Loaf", category: "ROTI_PASTRY", unit: "loaf", basePrice: 45000, hpp: 22000, unitsSold7d: 14, batches: [{ code: "SD-2612A", qty: 10, offsetDays: 2 }] },
  { sku: "RP-004", name: "Brioche Cinnamon Roll", category: "ROTI_PASTRY", unit: "pcs", basePrice: 18000, hpp: 9500, unitsSold7d: 28, batches: [{ code: "BR-2612A", qty: 20, offsetDays: 1 }] },
  { sku: "RP-005", name: "Bagel Keju Panggang", category: "ROTI_PASTRY", unit: "pcs", basePrice: 16000, hpp: 8000, unitsSold7d: 21, batches: [{ code: "BG-2612A", qty: 24, offsetDays: 4 }] },
  { sku: "MN-001", name: "Cold Brew Arabika 250ml", category: "MINUMAN", unit: "botol", basePrice: 28000, hpp: 13500, unitsSold7d: 30, batches: [{ code: "CL-2612A", qty: 22, offsetDays: 3 }] },
  { sku: "MN-002", name: "Susu Almond Kurma 300ml", category: "MINUMAN", unit: "botol", basePrice: 32000, hpp: 16500, unitsSold7d: 18, batches: [{ code: "SA-2612A", qty: 16, offsetDays: 1 }] },
  { sku: "MN-003", name: "Matcha Oat Latte 250ml", category: "MINUMAN", unit: "botol", basePrice: 30000, hpp: 15000, unitsSold7d: 25, batches: [{ code: "MO-2612A", qty: 19, offsetDays: 2 }] },
  { sku: "MN-004", name: "Jus Jeruk Cold-Pressed 350ml", category: "MINUMAN", unit: "botol", basePrice: 26000, hpp: 14000, unitsSold7d: 12, batches: [{ code: "JJ-2612A", qty: 14, offsetDays: 0 }] },
  { sku: "KB-001", name: "Klepon Lumer Pandan", category: "KUE_BASAH", unit: "box", basePrice: 20000, hpp: 9500, unitsSold7d: 40, batches: [{ code: "KL-2612A", qty: 25, offsetDays: 0 }] },
  { sku: "KB-002", name: "Risoles Ragout Ayam", category: "KUE_BASAH", unit: "box", basePrice: 24000, hpp: 12000, unitsSold7d: 32, batches: [{ code: "RR-2612A", qty: 18, offsetDays: 1 }] },
  { sku: "KB-003", name: "Lapis Legit Mini", category: "KUE_BASAH", unit: "pcs", basePrice: 35000, hpp: 21000, unitsSold7d: 9, batches: [{ code: "LL-2612A", qty: 15, offsetDays: 6 }] },
  { sku: "KB-004", name: "Lemper Ayam Bakar", category: "KUE_BASAH", unit: "box", basePrice: 18000, hpp: 9000, unitsSold7d: 50, batches: [{ code: "LA-2612A", qty: 16, offsetDays: 1 }] },
  { sku: "KB-005", name: "Bolu Kukus Gula Aren", category: "KUE_BASAH", unit: "box", basePrice: 22000, hpp: 10500, unitsSold7d: 21, batches: [{ code: "BK-2612A", qty: 14, offsetDays: 3 }] },
  { sku: "BM-001", name: "Cream Cheese 250g", category: "BAHAN_MASAK", unit: "pack", basePrice: 58000, hpp: 36000, unitsSold7d: 6, batches: [{ code: "CC-2612A", qty: 18, offsetDays: 12 }] },
  { sku: "BM-002", name: "Whipping Cream Cair 1L", category: "BAHAN_MASAK", unit: "kotak", basePrice: 68000, hpp: 42000, unitsSold7d: 5, batches: [{ code: "WC-2612A", qty: 14, offsetDays: 15 }] },
  { sku: "BM-003", name: "Tepung Almond Halus 500g", category: "BAHAN_MASAK", unit: "pack", basePrice: 95000, hpp: 60000, unitsSold7d: 4, batches: [{ code: "TA-2612A", qty: 12, offsetDays: 45 }] },
  { sku: "BM-004", name: "Unsalted Butter Block 250g", category: "BAHAN_MASAK", unit: "block", basePrice: 52000, hpp: 33000, unitsSold7d: 10, batches: [{ code: "UB-2612A", qty: 20, offsetDays: 5 }] },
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
