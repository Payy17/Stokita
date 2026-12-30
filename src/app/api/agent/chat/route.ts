import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";
import { computeFinalPrice } from "@/lib/pricing";
import { wibDateKey } from "@/lib/wib";

const chatSchema = z.object({
  message: z.string().trim().min(1).max(800),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().max(1200),
      })
    )
    .max(12)
    .optional(),
});

interface AppliedChange {
  productName: string;
  discountPct: number;
  finalPrice: number;
  qty: number;
  selected: boolean;
  belowHpp: boolean;
}

const TOOL_DECLARATIONS = [
  {
    functionDeclarations: [
      {
        name: "update_promo_item",
        description:
          "Memperbarui diskon, jumlah qty promo, atau status terpilih dari satu item di draf promo hari ini. HANYA boleh dipanggil setelah pengguna secara eksplisit menyatakan setuju / ya / terapkan.",
        parameters: {
          type: "OBJECT",
          properties: {
            promoItemId: { type: "STRING", description: "ID item promo dari konteks draf." },
            discountPct: { type: "NUMBER", description: "Persentase diskon baru antara 5 sampai 70." },
            qty: { type: "NUMBER", description: "Jumlah qty promo baru minimal 1." },
            selected: { type: "BOOLEAN", description: "Apakah item ikut ditayangkan." },
          },
          required: ["promoItemId"],
        },
      },
    ],
  },
];

export async function POST(request: Request) {
  const session = await getStaffSession();
  if (!session) return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Pesan tidak valid." }, { status: 422 });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ error: "GEMINI_API_KEY belum dipasang di environment." }, { status: 503 });
  }

  const lockKey = `scan:${wibDateKey(new Date())}`;
  const scan = await prisma.scanRun.findUnique({
    where: { lockKey },
    include: {
      draft: {
        include: {
          items: {
            include: { batch: { include: { product: true } } },
            orderBy: [{ daysToExpiry: "asc" }],
          },
        },
      },
    },
  });

  const draft = scan?.draft;
  const editable = draft && (draft.status === "DRAFT" || draft.status === "REVISION_REQUESTED");
  const draftContext = draft
    ? {
        promoDate: draft.promoDate,
        status: draft.status,
        editable,
        revisionNote: draft.revisionNote || null,
        items: draft.items.map((item) => ({
          promoItemId: item.id,
          productName: item.batch.product.name,
          batchCode: item.batch.batchCode,
          maxQty: item.batch.qty,
          selected: item.selected,
          qty: item.qty,
          daysToExpiry: item.daysToExpiry,
          originalPrice: item.originalPrice,
          hppUnit: item.hppUnit,
          discountPct: item.discountPct,
          finalPrice: item.finalPrice,
          belowHpp: item.finalPrice < item.hppUnit,
        })),
      }
    : null;

  const systemText = [
    "Anda adalah Stokita AI, asisten agen operasional toko ritel Indonesia.",
    "Jawab singkat, jelas, dan langsung pada poin revisi dalam Bahasa Indonesia.",
    "Aturan wajib Human-in-the-Loop:",
    "1. Saat pengguna meminta revisi atau bertanya, JANGAN panggil tool update_promo_item dulu. Rinci produk, nilai lama -> nilai baru, status aman di atas HPP atau di bawah HPP, lalu akhiri dengan pertanyaan konfirmasi apakah pengguna setuju.",
    "2. HANYA ketika pengguna sudah eksplisit menjawab setuju / ya / terapkan / ok lanjut pada usulan sebelumnya, panggil tool update_promo_item untuk menerapkan perubahan ke database.",
    "3. Jika status draf bukan DRAFT atau REVISION_REQUESTED, beri tahu pengguna untuk Reset Draf atau minta revisi dari bos terlebih dahulu.",
    draftContext
      ? `Konteks draf hari ini: ${JSON.stringify(draftContext)}`
      : "Saat ini belum ada draf promo aktif hari ini.",
  ].join("\n");

  const contents = [
    ...(parsed.data.history || []).map((entry) => ({
      role: entry.role === "assistant" ? "model" : "user",
      parts: [{ text: entry.text }],
    })),
    { role: "user", parts: [{ text: parsed.data.message }] },
  ];

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents,
        tools: editable ? TOOL_DECLARATIONS : undefined,
        generationConfig: { temperature: 0.25, maxOutputTokens: 500 },
      }),
    });

    if (!response.ok) {
      return NextResponse.json({ error: "Stokita AI sedang sibuk. Coba lagi sebentar." }, { status: 502 });
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            text?: string;
            functionCall?: { name: string; args?: Record<string, unknown> };
          }>;
        };
      }>;
    };

    const parts = payload.candidates?.[0]?.content?.parts || [];
    const fnCalls = parts.filter((part) => part.functionCall?.name === "update_promo_item");
    const appliedChanges: AppliedChange[] = [];

    if (editable && draft && fnCalls.length > 0) {
      const itemMap = new Map(draft.items.map((item) => [item.id, item]));
      for (const part of fnCalls) {
        const args = part.functionCall?.args || {};
        const promoItemId = typeof args.promoItemId === "string" ? args.promoItemId : "";
        const target = itemMap.get(promoItemId);
        if (!target) continue;

        const nextDiscount =
          typeof args.discountPct === "number" && Number.isFinite(args.discountPct)
            ? Math.max(5, Math.min(70, Math.round(args.discountPct)))
            : target.discountPct;
        const nextQty =
          typeof args.qty === "number" && Number.isFinite(args.qty)
            ? Math.max(1, Math.min(target.batch.qty, Math.round(args.qty)))
            : target.qty;
        const nextSelected = typeof args.selected === "boolean" ? args.selected : target.selected;
        const nextFinalPrice = computeFinalPrice(target.originalPrice, nextDiscount);
        const nextWriteOff = Math.min(nextQty, target.qty) * target.hppUnit;

        await prisma.promoItem.update({
          where: { id: target.id },
          data: {
            discountPct: nextDiscount,
            finalPrice: nextFinalPrice,
            qty: nextQty,
            stockLeft: nextQty,
            selected: nextSelected,
            writeOffAvoided: nextWriteOff,
          },
        });

        await prisma.auditLog.create({
          data: {
            actor: `${session.user.email} (via Stokita AI)`,
            action: "AI_REVISION_APPLIED",
            entityId: draft.id,
            note: `${target.batch.product.name}: -${target.discountPct}% -> -${nextDiscount}%, qty ${target.qty} -> ${nextQty}, ikut=${nextSelected}`,
          },
        });

        appliedChanges.push({
          productName: target.batch.product.name,
          discountPct: nextDiscount,
          finalPrice: nextFinalPrice,
          qty: nextQty,
          selected: nextSelected,
          belowHpp: nextFinalPrice < target.hppUnit,
        });
      }
    }

    const textReply = parts
      .map((part) => part.text || "")
      .join("\n")
      .trim();

    const summaryReply =
      appliedChanges.length > 0
        ? `Perubahan diterapkan ke database:\n${appliedChanges
            .map(
              (c) =>
                `- ${c.productName}: -${c.discountPct}% (Rp ${c.finalPrice.toLocaleString("id-ID")}), qty ${c.qty}${c.belowHpp ? " [di bawah HPP]" : " [aman]"}`
            )
            .join("\n")}${textReply ? `\n\n${textReply}` : "\n\nSilakan tinjau di halaman Approvals atau kirim ulang ke bos."}`
        : textReply;

    if (!summaryReply) {
      return NextResponse.json({ error: "Tidak ada balasan dari Stokita AI." }, { status: 502 });
    }

    return NextResponse.json({ reply: summaryReply, appliedChanges });
  } catch {
    return NextResponse.json({ error: "Koneksi ke Stokita AI timeout." }, { status: 504 });
  }
}
