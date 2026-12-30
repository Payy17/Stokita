import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";

const updateBatchSchema = z.object({
  qty: z.number().int().min(0).max(10000).optional(),
  expiresAt: z.string().min(10).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Data pembaruan batch tidak valid." }, { status: 422 });
  }

  const updateData: { qty?: number; expiresAt?: Date } = {};
  if (typeof parsed.data.qty === "number") updateData.qty = parsed.data.qty;
  if (parsed.data.expiresAt) {
    const parsedDate = new Date(`${parsed.data.expiresAt}T23:59:00+07:00`);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: "Tanggal kedaluwarsa tidak valid." }, { status: 422 });
    }
    updateData.expiresAt = parsedDate;
  }

  try {
    const existing = await prisma.batch.findUnique({
      where: { id },
      include: { product: { select: { name: true, unit: true } } },
    });
    if (!existing) return NextResponse.json({ error: "Batch tidak ditemukan." }, { status: 404 });
    const batch = await prisma.batch.update({ where: { id }, data: updateData });
    if (typeof updateData.qty === "number" && updateData.qty !== existing.qty) {
      const diff = updateData.qty - existing.qty;
      await prisma.auditLog.create({
        data: {
          actor: session.user.email,
          action: diff > 0 ? "STOCK_IN" : "STOCK_OUT",
          entityId: batch.id,
          note: `${existing.product.name} ${diff > 0 ? "+" : ""}${diff} ${existing.product.unit} (${existing.batchCode})`,
        },
      });
    }
    return NextResponse.json({ batch });
  } catch {
    return NextResponse.json({ error: "Batch tidak ditemukan." }, { status: 404 });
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
    const existing = await prisma.batch.findUnique({
      where: { id },
      include: { product: { select: { name: true } } },
    });
    if (!existing) return NextResponse.json({ error: "Batch tidak ditemukan." }, { status: 404 });
    await prisma.batch.delete({ where: { id } });
    await prisma.auditLog.create({
      data: {
        actor: session.user.email,
        action: "STOCK_OUT",
        entityId: id,
        note: `Batch dihapus: ${existing.product.name} (${existing.batchCode})`,
      },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Batch tidak ditemukan." }, { status: 404 });
  }
}
