import { NextResponse } from "next/server";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";

export async function DELETE() {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  await prisma.$transaction([
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.promoItem.deleteMany(),
    prisma.promoDraft.deleteMany(),
    prisma.scanRun.deleteMany(),
    prisma.batch.deleteMany(),
    prisma.product.deleteMany(),
  ]);

  await prisma.auditLog.create({
    data: {
      actor: session.user.email,
      action: "INVENTORY_CLEARED",
      entityId: "products",
      note: "Seluruh produk dan batch dihapus.",
    },
  });

  return NextResponse.json({ ok: true });
}
