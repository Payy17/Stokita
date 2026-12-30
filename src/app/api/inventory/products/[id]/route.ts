import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";

const updateProductSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  category: z.enum(["KEBUTUHAN_HARIAN", "MAKANAN_KEMASAN", "MINUMAN_DAIRY", "PERAWATAN_RUMAH"]).optional(),
  unit: z.string().min(1).max(24).optional(),
  basePrice: z.number().int().min(500).max(10000000).optional(),
  hpp: z.number().int().min(100).max(10000000).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data produk tidak valid." }, { status: 422 });
  }

  try {
    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.category ? { category: parsed.data.category } : {}),
        ...(parsed.data.unit ? { unit: parsed.data.unit.trim() } : {}),
        ...(typeof parsed.data.basePrice === "number" ? { basePrice: parsed.data.basePrice } : {}),
        ...(typeof parsed.data.hpp === "number" ? { hpp: parsed.data.hpp } : {}),
      },
    });
    return NextResponse.json({ product });
  } catch {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  const { id } = await context.params;
  try {
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }
}
