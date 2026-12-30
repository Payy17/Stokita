export interface BatchInput {
  batchId: string;
  productId: string;
  productName: string;
  qty: number;
  originalPrice: number;
  hppUnit: number;
  unitsSold7d: number;
  daysToExpiry: number;
}

export interface AiRecommendation {
  batchId: string;
  discountPct: number;
  reason: string;
}

export interface PricingDecision {
  batchId: string;
  qty: number;
  originalPrice: number;
  discountPct: number;
  finalPrice: number;
  hppUnit: number;
  daysToExpiry: number;
  sellRiskRatio: number;
  belowHpp: boolean;
  eligible: boolean;
  reason: string;
  expectedSold: number;
  writeOffAvoided: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function roundTo500(value: number): number {
  return Math.max(500, Math.round(value / 500) * 500);
}

export function computeSellRiskRatio(
  qty: number,
  unitsSold7d: number,
  daysLeft: number
): number {
  const dailyVelocity = Math.max(0, unitsSold7d) / 7;
  const horizon = Math.max(daysLeft, 1);
  return qty / Math.max(dailyVelocity * horizon, 0.1);
}

function liftFactor(discountPct: number): number {
  if (discountPct >= 45) return 2.4;
  if (discountPct >= 30) return 1.85;
  if (discountPct >= 20) return 1.45;
  return 1.2;
}

function computeRuleDiscount(daysLeft: number, riskRatio: number): number {
  let base = 15;
  if (daysLeft <= 1) base = 50;
  else if (daysLeft <= 3) base = 35;
  else if (daysLeft <= 7) base = 20;

  let bump = 0;
  if (riskRatio >= 2) bump = 10;
  else if (riskRatio >= 1.5) bump = 5;

  return clamp(base + bump, 5, 70);
}

function buildRuleReason(daysLeft: number, riskRatio: number): string {
  if (daysLeft === 0) return "Kedaluwarsa hari ini, percepat penjualan agar tidak terbuang.";
  if (daysLeft === 1) return "Sisa 1 hari simpan, diskon agresif menjaga arus kas.";
  if (daysLeft <= 3) return `Sisa ${daysLeft} hari simpan dengan rasio risiko ${riskRatio.toFixed(1)}x.`;
  if (daysLeft <= 7) return `Mendekati batas simpan (${daysLeft} hari), stimulasi serapan pasar.`;
  return `Stok lambat terjual (rasio risiko ${riskRatio.toFixed(1)}x), dorong perputaran.`;
}

export function computeFinalPrice(originalPrice: number, discountPct: number): number {
  const clamped = clamp(Math.round(discountPct), 0, 80);
  return roundTo500(originalPrice * (1 - clamped / 100));
}

export function evaluateBatch(input: BatchInput): PricingDecision {
  const safeDays = Math.max(0, input.daysToExpiry);
  const riskRatio = computeSellRiskRatio(input.qty, input.unitsSold7d, safeDays);
  const eligible = safeDays <= 7 || riskRatio >= 1.5;
  const discountPct = computeRuleDiscount(safeDays, riskRatio);
  const finalPrice = computeFinalPrice(input.originalPrice, discountPct);
  const belowHpp = finalPrice < input.hppUnit;
  const dailyVelocity = Math.max(0, input.unitsSold7d) / 7;
  const expectedSold = Math.min(
    input.qty,
    Math.ceil(Math.max(dailyVelocity, 0.5) * Math.max(safeDays, 1) * liftFactor(discountPct))
  );
  const writeOffAvoided = expectedSold * input.hppUnit;

  return {
    batchId: input.batchId,
    qty: input.qty,
    originalPrice: input.originalPrice,
    discountPct,
    finalPrice,
    hppUnit: input.hppUnit,
    daysToExpiry: safeDays,
    sellRiskRatio: Number(riskRatio.toFixed(2)),
    belowHpp,
    eligible,
    reason: buildRuleReason(safeDays, riskRatio),
    expectedSold,
    writeOffAvoided,
  };
}

export function runRuleEngine(inputs: BatchInput[]): PricingDecision[] {
  return inputs.map(evaluateBatch).filter((decision) => decision.eligible);
}

export function applyGuardrails(
  inputs: BatchInput[],
  proposals: AiRecommendation[] | null
): PricingDecision[] {
  const proposalMap = new Map((proposals ?? []).map((p) => [p.batchId, p]));
  const decisions: PricingDecision[] = [];

  for (const input of inputs) {
    const base = evaluateBatch(input);
    if (!base.eligible) continue;

    const proposal = proposalMap.get(input.batchId);
    if (!proposal) {
      decisions.push(base);
      continue;
    }

    const discountPct = Number.isFinite(proposal.discountPct)
      ? clamp(Math.round(proposal.discountPct), 5, 70)
      : base.discountPct;
    const finalPrice = computeFinalPrice(input.originalPrice, discountPct);
    const belowHpp = finalPrice < input.hppUnit;
    const dailyVelocity = Math.max(0, input.unitsSold7d) / 7;
    const expectedSold = Math.min(
      input.qty,
      Math.ceil(Math.max(dailyVelocity, 0.5) * Math.max(base.daysToExpiry, 1) * liftFactor(discountPct))
    );
    const cleanedReason =
      typeof proposal.reason === "string" && proposal.reason.trim().length >= 8
        ? proposal.reason.trim().slice(0, 180)
        : base.reason;

    decisions.push({
      ...base,
      discountPct,
      finalPrice,
      belowHpp,
      expectedSold,
      writeOffAvoided: expectedSold * input.hppUnit,
      reason: cleanedReason,
    });
  }

  return decisions.sort((a, b) => a.daysToExpiry - b.daysToExpiry || b.sellRiskRatio - a.sellRiskRatio);
}

export function computeSummary(
  items: Array<{ qty: number; hppUnit: number; writeOffAvoided: number; selected?: boolean; finalPrice?: number }>
): { writeOffAvoided: number; totalHppExposure: number; saveRate: number; hasBelowHpp: boolean } {
  const active = items.filter((item) => item.selected !== false);
  const writeOffAvoided = active.reduce((sum, item) => sum + item.writeOffAvoided, 0);
  const totalHppExposure = active.reduce((sum, item) => sum + item.qty * item.hppUnit, 0);
  const saveRate =
    totalHppExposure > 0 ? Math.min(100, Math.round((writeOffAvoided / totalHppExposure) * 1000) / 10) : 0;
  const hasBelowHpp = active.some(
    (item) => typeof item.finalPrice === "number" && item.finalPrice < item.hppUnit
  );

  return { writeOffAvoided, totalHppExposure, saveRate, hasBelowHpp };
}

export function isRestockHold(
  qtyWithin21Days: number,
  unitsSold7d: number
): boolean {
  const dailyVelocity = Math.max(0, unitsSold7d) / 7;
  return qtyWithin21Days > dailyVelocity * 21;
}
