import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";
import { computeFinalPrice, computeSummary } from "@/lib/pricing";
import { isValidEndsAtTime, sessionWindow } from "@/lib/wib";

const patchSchema = z.object({
  endsAtTime: z.string().optional(),
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        selected: z.boolean().optional(),
        qty: z.number().int().min(1).max(10000).optional(),
        discountPct: z.number().int().min(5).max(70).optional(),
      })
    )
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload perubahan draf tidak valid." }, { status: 422 });
  }

  const draft = await prisma.promoDraft.findUnique({
    where: { id },
    include: { items: { include: { batch: true } } },
  });

  if (!draft) return NextResponse.json({ error: "Draf tidak ditemukan." }, { status: 404 });
  if (draft.status !== "DRAFT" && draft.status !== "REVISION_REQUESTED") {
    return NextResponse.json({ error: "Draf sudah dikunci untuk tinjauan atau keputusan bos." }, { status: 409 });
  }

  if (parsed.data.endsAtTime && !isValidEndsAtTime(parsed.data.endsAtTime)) {
    return NextResponse.json({ error: "Jam tutup sesi harus di antara 16:30 dan 23:59 WIB." }, { status: 422 });
  }

  await prisma.$transaction(async (tx) => {
    if (parsed.data.endsAtTime) {
      const window = sessionWindow(draft.promoDate, parsed.data.endsAtTime);
      await tx.promoDraft.update({
        where: { id: draft.id },
        data: { endsAt: window.endsAt },
      });
    }

    if (parsed.data.items) {
      const itemMap = new Map(draft.items.map((item) => [item.id, item]));
      for (const patch of parsed.data.items) {
        const current = itemMap.get(patch.id);
        if (!current) continue;
        const nextQty = typeof patch.qty === "number" ? Math.min(patch.qty, current.batch.qty) : current.qty;
        const nextDiscount = typeof patch.discountPct === "number" ? patch.discountPct : current.discountPct;
        const nextFinalPrice = computeFinalPrice(current.originalPrice, nextDiscount);
        const nextSelected = typeof patch.selected === "boolean" ? patch.selected : current.selected;
        const ratio = current.qty > 0 ? nextQty / current.qty : 1;
        const nextAvoided = Math.min(nextQty * current.hppUnit, Math.round(current.writeOffAvoided * ratio));

        await tx.promoItem.update({
          where: { id: current.id },
          data: {
            selected: nextSelected,
            qty: nextQty,
            stockLeft: nextQty,
            discountPct: nextDiscount,
            finalPrice: nextFinalPrice,
            writeOffAvoided: nextAvoided,
          },
        });
      }
    }
  });

  const updated = await prisma.promoDraft.findUnique({
    where: { id: draft.id },
    include: {
      items: {
        include: { batch: { include: { product: true } } },
        orderBy: [{ daysToExpiry: "asc" }, { writeOffAvoided: "desc" }],
      },
    },
  });

  return NextResponse.json({
    draft: updated,
    summary: updated ? computeSummary(updated.items) : null,
  });
}
