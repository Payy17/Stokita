import { NextResponse } from "next/server";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";

export async function POST() {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  await prisma.$transaction([
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.broadcastLog.deleteMany(),
    prisma.emailLog.deleteMany(),
    prisma.bossToken.deleteMany(),
    prisma.promoItem.deleteMany(),
    prisma.promoDraft.deleteMany(),
    prisma.scanRun.deleteMany(),
  ]);

  await prisma.auditLog.create({
    data: {
      actor: session.user.email,
      action: "DEMO_RESET_STOREFRONT",
      entityId: "storefront",
      note: "Etalase, draf promo, dan pesanan pembeli dikosongkan untuk demo.",
    },
  });

  return NextResponse.json({ ok: true });
}
