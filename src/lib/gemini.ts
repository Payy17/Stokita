import { applyGuardrails, evaluateBatch, type AiRecommendation, type BatchInput, type PricingDecision } from "./pricing";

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
    "Anda adalah Stokita AI, analis harga UMKM F&B kemasan, roti, dan bakery lokal Indonesia.",
    "Berikan rekomendasi diskon (5-70%, prioritaskan >= 40% untuk H-0 sampai H-3 kritis) untuk setiap batch near-expiry agar meminimalkan write-off.",
    "Jika menyarankan paket rescue bundle, WAJIB pilih kombinasi produk yang homogen/serasi (misal roti + pastry atau susu + kopi) dan tulis isi paket secara transparan.",
    "Tulis reason singkat dalam bahasa Indonesia (maks 120 karakter) tanpa menyebutkan nama model AI.",
    `Data: ${JSON.stringify(compact)}`,
  ].join("\n");
}

function normalizeRecommendations(parsed: unknown): AiRecommendation[] | null {
  if (!Array.isArray(parsed)) return null;
  const items: AiRecommendation[] = [];
  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const batchId = typeof record.batchId === "string" ? record.batchId.trim() : "";
    const rawDiscount = Number(record.discountPct);
    const rawReason = typeof record.reason === "string" ? record.reason.trim() : "";
    if (!batchId || !Number.isFinite(rawDiscount) || rawReason.length < 4) continue;
    items.push({
      batchId,
      discountPct: Math.max(5, Math.min(70, Math.round(rawDiscount))),
      reason: rawReason.slice(0, 180),
    });
  }
  return items.length > 0 ? items : null;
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
      signal: AbortSignal.timeout(15000),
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

    if (!response.ok) {
      console.error("gemini http error", response.status);
      return null;
    }

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      console.error("gemini empty text");
      return null;
    }

    const parsed = JSON.parse(rawText);
    const normalized = normalizeRecommendations(parsed);
    if (!normalized) console.error("gemini invalid payload shape");
    return normalized;
  } catch (err) {
    console.error("gemini request failed", err instanceof Error ? err.message : "unknown");
    return null;
  }
}

export async function generatePricingPlan(
  inputs: BatchInput[]
): Promise<{ decisions: PricingDecision[]; source: "gemini" | "rule-engine" }> {
  const eligibleInputs = inputs.filter((item) => evaluateBatch(item).eligible);
  const proposals = await fetchGeminiRecommendations(eligibleInputs);
  return {
    decisions: applyGuardrails(eligibleInputs, proposals),
    source: proposals ? "gemini" : "rule-engine",
  };
}
