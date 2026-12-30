import { z } from "zod";
import { applyGuardrails, type AiRecommendation, type BatchInput, type PricingDecision } from "./pricing";

const aiResponseSchema = z.array(
  z.object({
    batchId: z.string().min(1),
    discountPct: z.number().min(5).max(70),
    reason: z.string().min(4).max(180),
  })
);

function buildPrompt(inputs: BatchInput[]): string {
  const compact = inputs.map((item) => ({
    batchId: item.batchId,
    productName: item.productName,
    qty: item.qty,
    daysToExpiry: item.daysToExpiry,
    originalPrice: item.originalPrice,
    hppUnit: item.hppUnit,
    unitsSold7d: item.unitsSold7d,
  }));

  return [
    "Anda adalah Stokita AI, analis harga toko ritel dan minimarket serba ada Indonesia.",
    "Berikan rekomendasi diskon (5-70%) untuk setiap batch produk near-expiry agar meminimalkan write-off namun tetap menjaga margin bila memungkinkan.",
    "Tulis reason singkat dalam bahasa Indonesia (maks 120 karakter) tanpa menyebutkan nama model AI.",
    `Data: ${JSON.stringify(compact)}`,
  ].join("\n");
}

async function fetchGeminiRecommendations(inputs: BatchInput[]): Promise<AiRecommendation[] | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || inputs.length === 0) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt(inputs) }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                batchId: { type: "STRING" },
                discountPct: { type: "NUMBER" },
                reason: { type: "STRING" },
              },
              required: ["batchId", "discountPct", "reason"],
            },
          },
        },
      }),
    });

    if (!response.ok) return null;

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText);
    const validated = aiResponseSchema.safeParse(parsed);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}

export async function generatePricingPlan(
  inputs: BatchInput[]
): Promise<{ decisions: PricingDecision[]; source: "gemini" | "rule-engine" }> {
  const proposals = await fetchGeminiRecommendations(inputs);
  return {
    decisions: applyGuardrails(inputs, proposals),
    source: proposals ? "gemini" : "rule-engine",
  };
}
