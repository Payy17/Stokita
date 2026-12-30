import { after, NextResponse } from "next/server";
import { z } from "zod";
import { findValidBossToken } from "@/lib/boss-token";
import { dispatchTelegramBroadcast } from "@/lib/broadcast";
import { prisma } from "@/lib/db";
import { computeSummary } from "@/lib/pricing";
import { formatWibInputTime, isValidEndsAtTime, sessionWindow } from "@/lib/wib";

const decisionSchema = z.object({
  token: z.string().min(16),
  action: z.enum(["APPROVE", "REVISE", "REJECT"]),
  note: z.string().max(400).optional(),
  confirmLossOverride: z.boolean().optional(),
  endsAtTime: z.string().optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") || "";
  const lookup = await findValidBossToken(token);

  if (lookup.status === "INVALID") {
    return NextResponse.json({ error: "Tautan review tidak valid." }, { status: 401 });
  }
  if (lookup.status === "CONSUMED") {
    return NextResponse.json({ error: "Tautan review sudah pernah digunakan." }, { status: 410 });
  }
  if (lookup.status === "EXPIRED" || !lookup.record) {
    return NextResponse.json({ error: "Tautan review sudah kedaluwarsa (lebih dari 24 jam)." }, { status: 410 });
  }

  const draft = lookup.record.draft;
  const selectedItems = draft.items.filter((item) => item.selected);
  const summary = computeSummary(selectedItems);

  return NextResponse.json({
    draft: {
      id: draft.id,
      status: draft.status,
      promoDate: draft.promoDate,
      releaseAt: draft.releaseAt,
      endsAt: draft.endsAt,
      endsAtTime: formatWibInputTime(draft.endsAt),
      revisionNote: draft.revisionNote,
    },
    summary,
    items: selectedItems.map((item) => ({
      id: item.id,
      productName: item.batch.product.name,
      category: item.batch.product.category,
      unit: item.batch.product.unit,
      qty: item.qty,
      originalPrice: item.originalPrice,
      discountPct: item.discountPct,
      finalPrice: item.finalPrice,
      hppUnit: item.hppUnit,
      daysToExpiry: item.daysToExpiry,
      reason: item.reason,
      writeOffAvoided: item.writeOffAvoided,
      belowHpp: item.finalPrice < item.hppUnit,
    })),
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload keputusan tidak valid." }, { status: 400 });
  }

  const lookup = await findValidBossToken(parsed.data.token);
  if (lookup.status === "INVALID") {
    return NextResponse.json({ error: "Tautan review tidak valid." }, { status: 401 });
  }
  if (lookup.status === "CONSUMED") {
    return NextResponse.json({ error: "Tautan review sudah pernah digunakan." }, { status: 410 });
  }
  if (lookup.status === "EXPIRED" || !lookup.record) {
    return NextResponse.json({ error: "Tautan review sudah kedaluwarsa." }, { status: 410 });
  }

  const tokenRecord = lookup.record;
  const draft = tokenRecord.draft;
  const selectedItems = draft.items.filter((item) => item.selected);
  const summary = computeSummary(selectedItems);

  if (parsed.data.action === "REVISE" && !parsed.data.note?.trim()) {
    return NextResponse.json({ error: "Catatan revisi wajib diisi." }, { status: 422 });
  }
  if (parsed.data.action === "REJECT" && !parsed.data.note?.trim()) {
    return NextResponse.json({ error: "Alasan penolakan wajib diisi." }, { status: 422 });
  }
  if (parsed.data.action === "APPROVE" && summary.hasBelowHpp && !parsed.data.confirmLossOverride) {
    return NextResponse.json(
      { error: "Terdapat SKU di bawah HPP. Centang confirmLossOverride untuk menyetujui." },
      { status: 422 }
    );
  }
  if (parsed.data.endsAtTime && !isValidEndsAtTime(parsed.data.endsAtTime)) {
    return NextResponse.json({ error: "Jam tutup sesi harus di antara 16:30 dan 23:59 WIB." }, { status: 422 });
  }

  const nextEndsAt = parsed.data.endsAtTime
    ? sessionWindow(draft.promoDate, parsed.data.endsAtTime).endsAt
    : draft.endsAt;

  const bossActor = process.env.BOSS_EMAIL || "bos@stokita.demo";

  const consumed = await prisma.$transaction(async (tx) => {
    const tokenUpdate = await tx.bossToken.updateMany({
      where: { id: tokenRecord.id, consumedAt: null },
      data: { consumedAt: new Date() },
    });

    if (tokenUpdate.count === 0) return false;

    const status =
      parsed.data.action === "APPROVE"
        ? "APPROVED"
        : parsed.data.action === "REVISE"
          ? "REVISION_REQUESTED"
          : "REJECTED";

    await tx.promoDraft.update({
      where: { id: draft.id },
      data: {
        status,
        endsAt: nextEndsAt,
        confirmLossOverride: parsed.data.action === "APPROVE" && Boolean(parsed.data.confirmLossOverride),
        revisionNote: parsed.data.action === "REVISE" ? parsed.data.note?.trim() : draft.revisionNote,
        rejectReason: parsed.data.action === "REJECT" ? parsed.data.note?.trim() : draft.rejectReason,
        decidedAt: new Date(),
      },
    });

    await tx.auditLog.create({
      data: {
        actor: bossActor,
        action: `BOSS_${parsed.data.action}`,
        entityId: draft.id,
        note: parsed.data.note?.trim() || (parsed.data.endsAtTime ? `Batas sesi diatur ke ${parsed.data.endsAtTime} WIB.` : "Keputusan dicatat."),
      },
    });

    return true;
  });

  if (!consumed) {
    return NextResponse.json({ error: "Tautan review sudah pernah digunakan." }, { status: 410 });
  }

  if (parsed.data.action === "APPROVE") {
    const broadcastPayload = {
      draftId: draft.id,
      promoDate: draft.promoDate,
      releaseAt: draft.releaseAt,
      endsAt: nextEndsAt,
      items: selectedItems.map((item) => ({
        productName: item.batch.product.name,
        discountPct: item.discountPct,
        stockLeft: item.stockLeft,
        finalPrice: item.finalPrice,
      })),
    };

    after(async () => {
      await dispatchTelegramBroadcast(broadcastPayload);
    });
  }

  return NextResponse.json({
    ok: true,
    status:
      parsed.data.action === "APPROVE"
        ? "APPROVED"
        : parsed.data.action === "REVISE"
          ? "REVISION_REQUESTED"
          : "REJECTED",
    endsAt: nextEndsAt,
  });
}
