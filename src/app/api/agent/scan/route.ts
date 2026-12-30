import { NextResponse } from "next/server";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";
import { generatePricingPlan } from "@/lib/gemini";
import { computeSummary } from "@/lib/pricing";
import { daysToExpiry, sessionWindow, wibDateKey } from "@/lib/wib";

function serializeDraft(
  draft: {
    id: string;
    status: string;
    promoDate: string;
    releaseAt: Date;
    endsAt: Date;
    revisionNote: string | null;
    rejectReason: string | null;
    items: Array<{
      id: string;
      batchId: string;
      selected: boolean;
      qty: number;
      stockLeft: number;
      originalPrice: number;
      discountPct: number;
      finalPrice: number;
      hppUnit: number;
      daysToExpiry: number;
      reason: string;
      writeOffAvoided: number;
      batch: {
        batchCode: string;
        product: { name: string; sku: string; category: string; unit: string };
      };
    }>;
  },
  lockKey: string,
  batchCount: number,
  reused: boolean,
  source: "gemini" | "rule-engine" = "rule-engine"
) {
  const summary = computeSummary(draft.items);
  return {
    lockKey,
    reused,
    source,
    batchCount,
    draft: {
      id: draft.id,
      status: draft.status,
      promoDate: draft.promoDate,
      releaseAt: draft.releaseAt,
      endsAt: draft.endsAt,
      revisionNote: draft.revisionNote,
      rejectReason: draft.rejectReason,
    },
    summary,
    items: draft.items.map((item) => ({
      id: item.id,
      batchId: item.batchId,
      batchCode: item.batch.batchCode,
      productName: item.batch.product.name,
      sku: item.batch.product.sku,
      category: item.batch.product.category,
      unit: item.batch.product.unit,
      selected: item.selected,
      qty: item.qty,
      stockLeft: item.stockLeft,
      originalPrice: item.originalPrice,
      discountPct: item.discountPct,
      finalPrice: item.finalPrice,
      hppUnit: item.hppUnit,
      daysToExpiry: item.daysToExpiry,
      reason: item.reason,
      writeOffAvoided: item.writeOffAvoided,
      belowHpp: item.finalPrice < item.hppUnit,
    })),
  };
}

export async function POST() {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  const now = new Date();
  const promoDate = wibDateKey(now);
  const lockKey = `scan:${promoDate}`;

  const existing = await prisma.scanRun.findUnique({
    where: { lockKey },
    include: {
      draft: {
        include: {
          items: {
            include: { batch: { include: { product: true } } },
            orderBy: [{ daysToExpiry: "asc" }, { writeOffAvoided: "desc" }],
          },
        },
      },
    },
  });

  if (existing?.draft) {
    const scanAudit = await prisma.auditLog.findFirst({
      where: { entityId: existing.draft.id, action: "DAILY_SCAN_COMPLETED" },
      orderBy: { createdAt: "desc" },
    });
    const source: "gemini" | "rule-engine" = scanAudit?.note?.includes("Gemini") ? "gemini" : "rule-engine";
    return NextResponse.json(serializeDraft(existing.draft, lockKey, existing.batchCount, true, source));
  }

  let scanRun = existing;
  if (!scanRun) {
    try {
      scanRun = await prisma.scanRun.create({
        data: { lockKey },
        include: { draft: { include: { items: { include: { batch: { include: { product: true } } } } } } },
      });
    } catch {
      const concurrent = await prisma.scanRun.findUnique({
        where: { lockKey },
        include: {
          draft: {
            include: {
              items: {
                include: { batch: { include: { product: true } } },
                orderBy: [{ daysToExpiry: "asc" }, { writeOffAvoided: "desc" }],
              },
            },
          },
        },
      });
      if (concurrent?.draft) {
        return NextResponse.json(serializeDraft(concurrent.draft, lockKey, concurrent.batchCount, true));
      }
      return NextResponse.json({ error: "Pindai harian sedang diproses. Coba lagi sebentar." }, { status: 409 });
    }
  }

  const batches = await prisma.batch.findMany({
    where: { qty: { gt: 0 } },
    include: { product: true },
    orderBy: { expiresAt: "asc" },
  });

  const batchInputs = batches.map((batch) => ({
    batchId: batch.id,
    productId: batch.productId,
    productName: batch.product.name,
    qty: batch.qty,
    originalPrice: batch.product.basePrice,
    hppUnit: batch.product.hpp,
    unitsSold7d: batch.product.unitsSold7d,
    daysToExpiry: daysToExpiry(batch.expiresAt, now),
  }));

  const { decisions, source } = await generatePricingPlan(batchInputs);
  const window = sessionWindow(promoDate);

  const createdDraft = await prisma.$transaction(async (tx) => {
    const draft = await tx.promoDraft.create({
      data: {
        scanRunId: scanRun.id,
        status: "DRAFT",
        promoDate,
        releaseAt: window.releaseAt,
        endsAt: window.endsAt,
        items: {
          create: decisions.map((decision) => ({
            batchId: decision.batchId,
            selected: true,
            qty: decision.qty,
            stockLeft: decision.qty,
            originalPrice: decision.originalPrice,
            discountPct: decision.discountPct,
            finalPrice: decision.finalPrice,
            hppUnit: decision.hppUnit,
            daysToExpiry: decision.daysToExpiry,
            reason: decision.reason,
            writeOffAvoided: decision.writeOffAvoided,
          })),
        },
      },
      include: {
        items: {
          include: { batch: { include: { product: true } } },
          orderBy: [{ daysToExpiry: "asc" }, { writeOffAvoided: "desc" }],
        },
      },
    });

    await tx.scanRun.update({
      where: { id: scanRun.id },
      data: { finishedAt: new Date(), batchCount: batches.length },
    });

    await tx.auditLog.create({
      data: {
        actor: session.user.email,
        action: "DAILY_SCAN_COMPLETED",
        entityId: draft.id,
        note: `Pindai ${batches.length} batch oleh ${source === "gemini" ? "Stokita AI (Gemini)" : "Rule Engine"}, ${decisions.length} rekomendasi dibuat.`,
      },
    });

    return draft;
  });

  return NextResponse.json(serializeDraft(createdDraft, lockKey, batches.length, false, source));
}
