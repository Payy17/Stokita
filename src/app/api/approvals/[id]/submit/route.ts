import { NextResponse } from "next/server";
import { getStaffSession } from "@/auth";
import { createBossToken } from "@/lib/boss-token";
import { prisma } from "@/lib/db";
import { sendBossReviewEmail } from "@/lib/mailer";
import { computeSummary } from "@/lib/pricing";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  const { id } = await context.params;
  const draft = await prisma.promoDraft.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!draft) return NextResponse.json({ error: "Draf tidak ditemukan." }, { status: 404 });
  const isRegenerate = draft.status === "PENDING_BOSS";
  if (draft.status !== "DRAFT" && draft.status !== "REVISION_REQUESTED" && !isRegenerate) {
    return NextResponse.json({ error: "Draf tidak dapat dikirim pada status saat ini." }, { status: 409 });
  }

  const selectedItems = draft.items.filter((item) => item.selected);
  if (selectedItems.length === 0) {
    return NextResponse.json({ error: "Pilih minimal satu item sebelum mengirim ke bos." }, { status: 422 });
  }

  const summary = computeSummary(selectedItems);

  await prisma.bossToken.updateMany({
    where: { draftId: draft.id, consumedAt: null },
    data: { consumedAt: new Date() },
  });

  const { rawToken } = await createBossToken(draft.id);
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") || "https";
  const baseUrl = (process.env.APP_URL?.trim() || (host ? `${proto}://${host}` : new URL(request.url).origin)).replace(/\/$/, "");
  const reviewUrl = `${baseUrl}/boss-review?token=${encodeURIComponent(rawToken)}`;
  const bossEmail = process.env.BOSS_EMAIL || "bos@stokita.demo";

  if (!isRegenerate) {
    await prisma.promoDraft.update({
      where: { id: draft.id },
      data: { status: "PENDING_BOSS" },
    });
  }

  const emailLog = await sendBossReviewEmail({
    draftId: draft.id,
    to: bossEmail,
    promoDate: draft.promoDate,
    releaseAt: draft.releaseAt,
    endsAt: draft.endsAt,
    writeOffAvoided: summary.writeOffAvoided,
    saveRate: summary.saveRate,
    skuCount: selectedItems.length,
    hasBelowHpp: summary.hasBelowHpp,
    reviewUrl,
  });

  await prisma.auditLog.create({
    data: {
      actor: session.user.email,
      action: isRegenerate ? "BOSS_TOKEN_REGENERATED" : "DRAFT_SUBMITTED_TO_BOSS",
      entityId: draft.id,
      note: isRegenerate
        ? `Tautan persetujuan baru dibuat ulang untuk ${bossEmail} (token lama dibatalkan).`
        : `Dikirim ke ${bossEmail} (${selectedItems.length} SKU).`,
    },
  });

  return NextResponse.json({
    ok: true,
    status: "PENDING_BOSS",
    regenerated: isRegenerate,
    emailStatus: emailLog.status,
    reviewUrl,
  });
}
