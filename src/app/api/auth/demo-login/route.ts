import { NextResponse } from "next/server";
import { createStaffSession } from "@/auth";
import { prisma } from "@/lib/db";
import { allowRequest, clientIp } from "@/lib/rate-limit";

function isDemoLoginEnabled(): boolean {
  const flag = process.env.ENABLE_DEMO_LOGIN?.trim().toLowerCase();
  if (flag === "true") return true;
  if (flag === "false") return false;
  return process.env.VERCEL_ENV !== "production";
}

export async function POST(request: Request) {
  if (!isDemoLoginEnabled()) {
    return NextResponse.json({ error: "Login demo dinonaktifkan." }, { status: 403 });
  }

  if (!allowRequest(`demo-login:${clientIp(request)}`, 10, 60_000)) {
    return NextResponse.json({ error: "Terlalu banyak percobaan login demo." }, { status: 429 });
  }

  const demoEmail = (process.env.STAFF_EMAIL || "staf@stokita.demo").trim().toLowerCase();
  const user = await prisma.staffUser.findUnique({ where: { email: demoEmail } });
  if (!user) {
    return NextResponse.json({ error: "Akun demo belum tersedia. Jalankan seed terlebih dahulu." }, { status: 404 });
  }

  await createStaffSession(user.id);
  return NextResponse.json({ user: { id: user.id, email: user.email, name: user.name } });
}
