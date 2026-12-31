import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";
import { daysToExpiry } from "@/lib/wib";

const createBatchSchema = z.object({
  productId: z.string().min(1),
  batchCode: z.string().min(3).max(32),
  qty: z.number().int().min(1).max(10000),
  expiresAt: z.string().optional().or(z.literal("")),
});

const createProductSchema = z.object({
  mode: z.literal("new"),
  name: z.string().min(2).max(120),
  category: z.enum(["KEBUTUHAN_HARIAN", "MAKANAN_KEMASAN", "MINUMAN_DAIRY", "PERAWATAN_RUMAH"]),
  unit: z.string().min(1).max(24).default("pcs"),
  basePrice: z.number().int().min(500).max(10000000),
  hpp: z.number().int().min(100).max(10000000),
  sku: z.string().max(24).optional(),
  batchCode: z.string().max(32).optional(),
  qty: z.number().int().min(1).max(10000),
  expiresAt: z.string().optional().or(z.literal("")),
});

function buildCode(prefix: string, name: string): string {
  const letters = name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 3) || "PRD";
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${letters}${stamp}`;
}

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

  if (body && body.mode === "new") {
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Data produk baru tidak valid." }, { status: 422 });
    }

    const rawExp = parsed.data.expiresAt?.trim();
    const expiresDate = rawExp ? new Date(`${rawExp}T23:59:00+07:00`) : null;
    if (expiresDate && Number.isNaN(expiresDate.getTime())) {
      return NextResponse.json({ error: "Format tanggal kedaluwarsa tidak valid." }, { status: 422 });
    }

    const sku = parsed.data.sku?.trim().toUpperCase() || buildCode("SK", parsed.data.name);
    const batchCode = parsed.data.batchCode?.trim().toUpperCase() || buildCode("BT", parsed.data.name);

    try {
      const result = await prisma.$transaction(async (tx) => {
        const product = await tx.product.create({
          data: {
            sku,
            name: parsed.data.name.trim(),
            category: parsed.data.category,
            unit: parsed.data.unit.trim() || "pcs",
            basePrice: parsed.data.basePrice,
            hpp: parsed.data.hpp,
            unitsSold7d: 0,
          },
        });
        const batch = await tx.batch.create({
          data: {
            productId: product.id,
            batchCode,
            qty: parsed.data.qty,
            expiresAt: expiresDate,
          },
        });
        await tx.auditLog.create({
          data: {
            actor: session.user.email,
            action: "STOCK_IN",
            entityId: batch.id,
            note: `${product.name} +${batch.qty} ${product.unit} (${batch.batchCode})`,
          },
        });
        return { product, batch };
      });
      return NextResponse.json(result, { status: 201 });
    } catch {
      return NextResponse.json({ error: "SKU atau kode batch sudah digunakan." }, { status: 409 });
    }
  }

  const parsed = createBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data batch tidak valid." }, { status: 422 });
  }

  const rawExp = parsed.data.expiresAt?.trim();
  const expiresDate = rawExp ? new Date(`${rawExp}T23:59:00+07:00`) : null;
  if (expiresDate && Number.isNaN(expiresDate.getTime())) {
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
    await prisma.auditLog.create({
      data: {
        actor: session.user.email,
        action: "STOCK_IN",
        entityId: batch.id,
        note: `${product.name} +${batch.qty} ${product.unit} (${batch.batchCode})`,
      },
    });
    return NextResponse.json({ batch }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kode batch sudah digunakan." }, { status: 409 });
  }
}
