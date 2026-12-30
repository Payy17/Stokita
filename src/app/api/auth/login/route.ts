import { NextResponse } from "next/server";
import { z } from "zod";
import { createStaffSession, verifyPassword } from "@/auth";
import { prisma } from "@/lib/db";
import { allowRequest, clientIp } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  if (!allowRequest(`login:${clientIp(request)}`, 15, 60_000)) {
    return NextResponse.json({ error: "Terlalu banyak percobaan login. Coba lagi sebentar." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Email atau kata sandi tidak valid." }, { status: 400 });
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const allowedStaff = (process.env.STAFF_EMAIL || "").trim().toLowerCase();
  if (allowedStaff && normalizedEmail !== allowedStaff) {
    return NextResponse.json({ error: "Akun ini tidak memiliki akses operasional." }, { status: 403 });
  }

  try {
    const user = await prisma.staffUser.findUnique({ where: { email: normalizedEmail } });
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: "Email atau kata sandi salah." }, { status: 401 });
    }

    await createStaffSession(user.id);
    return NextResponse.json({ user: { id: user.id, email: user.email, name: user.name } });
  } catch {
    return NextResponse.json({ error: "Database belum siap atau gagal terhubung." }, { status: 500 });
  }
}
