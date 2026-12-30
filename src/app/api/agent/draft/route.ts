import { NextResponse } from "next/server";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";
import { wibDateKey } from "@/lib/wib";

export async function DELETE() {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  const lockKey = `scan:${wibDateKey(new Date())}`;
  const existing = await prisma.scanRun.findUnique({ where: { lockKey } });

  if (!existing) {
    return NextResponse.json({ ok: true, deleted: false });
  }

  await prisma.$transaction([
    prisma.orderItem.deleteMany({ where: { promoItem: { draft: { scanRunId: existing.id } } } }),
    prisma.order.deleteMany({ where: { items: { none: {} } } }),
    prisma.scanRun.delete({ where: { id: existing.id } }),
  ]);

  await prisma.auditLog.create({
    data: {
      actor: session.user.email,
      action: "DRAFT_RESET",
      entityId: existing.id,
      note: `Draf ${lockKey} direset untuk pindai ulang.`,
    },
  });

  return NextResponse.json({ ok: true, deleted: true });
}
