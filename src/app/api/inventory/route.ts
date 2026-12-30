import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";
import { daysToExpiry } from "@/lib/wib";

const createBatchSchema = z.object({
  productId: z.string().min(1),
  batchCode: z.string().min(3).max(32),
  qty: z.number().int().min(1).max(10000),
  expiresAt: z.string().min(10),
});

export async function GET() {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  const products = await prisma.product.findMany({
    include: { batches: { orderBy: { expiresAt: "asc" } } },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const now = new Date();
  const data = products.map((product) => ({
    ...product,
    batches: product.batches.map((batch) => ({
      ...batch,
      daysToExpiry: daysToExpiry(batch.expiresAt, now),
    })),
  }));

  return NextResponse.json({ products: data });
}

export async function POST(request: Request) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data batch tidak valid." }, { status: 422 });
  }

  const expiresDate = new Date(`${parsed.data.expiresAt}T23:59:00+07:00`);
  if (Number.isNaN(expiresDate.getTime())) {
    return NextResponse.json({ error: "Format tanggal kedaluwarsa tidak valid." }, { status: 422 });
  }

  const product = await prisma.product.findUnique({ where: { id: parsed.data.productId } });
  if (!product) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }

  try {
    const batch = await prisma.batch.create({
      data: {
        productId: product.id,
        batchCode: parsed.data.batchCode.trim().toUpperCase(),
        qty: parsed.data.qty,
        expiresAt: expiresDate,
      },
    });
    return NextResponse.json({ batch }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kode batch sudah digunakan." }, { status: 409 });
  }
}
