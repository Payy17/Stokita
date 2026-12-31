import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { TZDate } from "@date-fns/tz";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";
import { computeFinalPrice } from "@/lib/pricing";
import { daysToExpiry, NO_EXPIRY_DAYS, wibDateKey } from "@/lib/wib";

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
  const endsAt = new Date(new TZDate(y, m - 1, d, 23, 59, 59, WIB).getTime());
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

  const allBatches = await prisma.batch.findMany({
    where: { qty: { gt: 0 } },
    include: { product: true },
    orderBy: [{ expiresAt: "asc" }, { qty: "desc" }],
  });

  const perCategory = new Map<string, typeof allBatches>();
  for (const batch of allBatches) {
    const list = perCategory.get(batch.product.category) || [];
    if (list.length < 2) {
      list.push(batch);
      perCategory.set(batch.product.category, list);
    }
  }
  const batches = Array.from(perCategory.values()).flat();

  if (batches.length > 0) {
    const scanRun = await prisma.scanRun.create({
      data: {
        lockKey: `scan:retail-${promoDate}`,
        finishedAt: now,
        batchCount: allBatches.length,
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
            const left = daysToExpiry(batch.expiresAt, now);
            const isNoExpiry = left >= NO_EXPIRY_DAYS;
            const discountPct = isNoExpiry ? 30 : left <= 7 ? 45 : left <= 20 ? 35 : 25;
            const finalPrice = computeFinalPrice(batch.product.basePrice, discountPct);
            const reason = isNoExpiry
              ? "Overstock produk non-pangan: diskon untuk mempercepat perputaran rak."
              : `Sisa ${left} hari simpan: promo terukur agar stok terserap optimal.`;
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
              reason,
              writeOffAvoided: batch.qty * batch.product.hpp,
            };
          }),
        },
      },
    });

    const rawToken = randomBytes(24).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    await prisma.bossToken.create({
      data: {
        draftId: draft.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const reviewUrl = `${appUrl}/boss-review?token=${rawToken}`;
    await prisma.emailLog.create({
      data: {
        draftId: draft.id,
        to: process.env.BOSS_EMAIL || "bos@stokita.demo",
        subject: `[Stokita] Review Promo Ritel ${promoDate} (${batches.length} SKU)`,
        html: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #dce3de;border-radius:12px;">
          <h2 style="color:#066839;margin-top:0;">Permintaan Persetujuan Promo Ritel</h2>
          <p>Draf promo ritel untuk <strong>${promoDate}</strong> mencakup <strong>${batches.length} SKU</strong> di seluruh kategori.</p>
          <p style="margin:24px 0;"><a href="${reviewUrl}" style="background:#066839;color:#ffffff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700;">Buka Halaman Review Bos</a></p>
          <p style="font-size:12px;color:#55665e;">Tautan: ${reviewUrl}</p>
        </div>`,
        status: "SUCCESS",
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      actor: session.user.email,
      action: "DEMO_RESET",
      entityId: `demo:${promoDate}`,
      note: `Etalase demo di-reset dengan ${batches.length} SKU promo ritel aktif`,
    },
  });

  return NextResponse.json({
    ok: true,
    activeCount: batches.length,
    message: `Etalase demo aktif kembali dengan ${batches.length} SKU ritel di seluruh kategori.`,
  });
}
