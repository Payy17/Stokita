import { NextResponse } from "next/server";
import { createStaffSession } from "@/auth";
import { prisma } from "@/lib/db";

export async function POST() {
  const demoEmail = (process.env.STAFF_EMAIL || "staf@stokita.demo").trim().toLowerCase();
  const user = await prisma.staffUser.findUnique({ where: { email: demoEmail } });
  if (!user) {
    return NextResponse.json({ error: "Akun demo belum tersedia. Jalankan seed terlebih dahulu." }, { status: 404 });
  }

  await createStaffSession(user.id);
  return NextResponse.json({ user: { id: user.id, email: user.email, name: user.name } });
}
