import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";

function isResetAllowed(request: Request): boolean {
  const flag = process.env.ENABLE_DEMO_RESET?.trim().toLowerCase();
  if (flag === "false") return false;
  if (process.env.VERCEL_ENV === "production" && flag !== "true") return false;

  const secret = process.env.ADMIN_RESET_SECRET?.trim();
  if (!secret) return true;
  const supplied = request.headers.get("x-reset-secret") || "";
  const a = Buffer.from(secret);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function DELETE(request: Request) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  if (!isResetAllowed(request)) {
    return NextResponse.json({ error: "Fitur hapus massal dinonaktifkan." }, { status: 403 });
  }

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
