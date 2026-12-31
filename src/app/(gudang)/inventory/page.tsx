import { prisma } from "@/lib/db";
import { daysToExpiry } from "@/lib/wib";
import { InventoryClient } from "@/components/InventoryClient";

export default async function InventoryPage() {
  const now = new Date();
  const products = await prisma.product.findMany({
    include: { batches: { orderBy: { expiresAt: "asc" } } },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const serialized = products.map((product) => ({
    ...product,
    batches: product.batches.map((batch) => ({
      id: batch.id,
      batchCode: batch.batchCode,
      qty: batch.qty,
      expiresAt: batch.expiresAt ? batch.expiresAt.toISOString() : null,
      daysToExpiry: daysToExpiry(batch.expiresAt, now),
    })),
  }));

  return <InventoryClient initialProducts={serialized} />;
}
