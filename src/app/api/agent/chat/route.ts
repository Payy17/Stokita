import { NextResponse } from "next/server";
import { z } from "zod";
import { getStaffSession } from "@/auth";
import { prisma } from "@/lib/db";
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
  const draftContext = draft
    ? {
        promoDate: draft.promoDate,
        status: draft.status,
        revisionNote: draft.revisionNote || null,
        items: draft.items.map((item) => ({
          productName: item.batch.product.name,
          batchCode: item.batch.batchCode,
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
    "Anda adalah Stokita AI, asisten operasional toko ritel Indonesia.",
    "Jawab singkat, jelas, dan langsung pada poin revisi dalam Bahasa Indonesia.",
    "Setiap kali mengusulkan perubahan atau revisi harga/diskon/qty, sebutkan nama produk, nilai lama ke nilai baru, status aman di atas HPP atau di bawah HPP, lalu WAJIB tutup jawaban dengan pertanyaan konfirmasi apakah pengguna setuju sebelum perubahan diterapkan atau diajukan ke bos.",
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
        generationConfig: { temperature: 0.35, maxOutputTokens: 500 },
      }),
    });

    if (!response.ok) {
      return NextResponse.json({ error: "Stokita AI sedang sibuk. Coba lagi sebentar." }, { status: 502 });
    }

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply = payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!reply) {
      return NextResponse.json({ error: "Tidak ada balasan dari Stokita AI." }, { status: 502 });
    }

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json({ error: "Koneksi ke Stokita AI timeout." }, { status: 504 });
  }
}
