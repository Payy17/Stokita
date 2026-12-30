import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { TZDate } from "@date-fns/tz";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";
import { computeFinalPrice } from "@/lib/pricing";
import { daysToExpiry, wibDateKey } from "@/lib/wib";

const WIB = "Asia/Jakarta";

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

function resolveBaseUrl(request: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl) return envUrl.replace(/\/$/, "");
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "https";
  return host ? `${proto}://${host}` : new URL(request.url).origin;
}

export async function POST(request: Request) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  if (!isResetAllowed(request)) {
    return NextResponse.json({ error: "Fitur reset demo dinonaktifkan." }, { status: 403 });
  }

  const now = new Date();
  const promoDate = wibDateKey(now);
  const [y, m, d] = promoDate.split("-").map(Number);
  const releaseAt = new Date(new TZDate(y, m - 1, d, 0, 0, 0, WIB).getTime());
  const endsAt = new Date(new TZDate(y, m - 1, d, 23, 59, 0, WIB).getTime());
  const appUrl = resolveBaseUrl(request);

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

  const batches = await prisma.batch.findMany({
    where: { qty: { gt: 0 } },
    include: { product: true },
    orderBy: { expiresAt: "asc" },
    take: 5,
  });

  if (batches.length > 0) {
    const scanRun = await prisma.scanRun.create({
      data: {
        lockKey: `scan:demo-${promoDate}`,
        finishedAt: now,
        batchCount: batches.length,
      },
    });

    const draft = await prisma.promoDraft.create({
      data: {
        scanRunId: scanRun.id,
        status: "APPROVED",
        promoDate,
        releaseAt,
        endsAt,
        decidedAt: now,
        items: {
          create: batches.map((batch) => {
            const left = Math.max(0, daysToExpiry(batch.expiresAt, now));
            const discountPct = left <= 1 ? 50 : left <= 3 ? 40 : 30;
            const finalPrice = computeFinalPrice(batch.product.basePrice, discountPct);
            return {
              batchId: batch.id,
              selected: true,
              qty: batch.qty,
              stockLeft: batch.qty,
              originalPrice: batch.product.basePrice,
              discountPct,
              finalPrice,
              hppUnit: batch.product.hpp,
              daysToExpiry: left,
              reason: `Rescue promo H-${left} kategori ${batch.product.category}.`,
              writeOffAvoided: batch.qty * batch.product.hpp,
            };
          }),
        },
      },
    });

    const rawToken = randomBytes(24).toString("base64url");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    await prisma.bossToken.create({
      data: {
        draftId: draft.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const reviewUrl = `${appUrl}/boss-review?token=${encodeURIComponent(rawToken)}`;
    const html = `<!doctype html><html lang="id"><body style="margin:0;padding:24px;background:#f4f5f3;font-family:sans-serif;color:#17201f;"><div style="max-width:540px;margin:0 auto;background:#fff;border:1px solid #dcdcd6;border-radius:12px;overflow:hidden;"><div style="background:#0b6b66;color:#fff;padding:20px;"><h1 style="margin:0;font-size:18px;">Stokita v3.0 — Simulasi Review Bos</h1><p style="margin:6px 0 0;font-size:13px;">Promo ${promoDate} (${batches.length} SKU aktif)</p></div><div style="padding:20px;"><p style="font-size:14px;">Etalase direset dengan ${batches.length} produk aktif dan tautan review bos siap diuji.</p><a href="${reviewUrl}" style="display:inline-block;background:#ffc94a;color:#17201f;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:8px;margin-top:8px;">Buka Halaman Review Bos</a></div></div></body></html>`;

    await prisma.emailLog.create({
      data: {
        draftId: draft.id,
        to: process.env.BOSS_EMAIL || "bos@stokita.demo",
        subject: `[Stokita Demo] Review Promo ${promoDate} (${batches.length} SKU)`,
        html,
        status: "SUCCESS",
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      actor: session.user.email,
      action: "DEMO_RESET_STOREFRONT",
      entityId: "storefront",
      note: `Etalase direset ulang dengan ${batches.length} promo aktif siap demo.`,
    },
  });

  return NextResponse.json({ ok: true, activePromos: batches.length });
}
