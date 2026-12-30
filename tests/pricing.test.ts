import { describe, expect, it } from "vitest";
import { applyGuardrails, computeSummary, evaluateBatch, isRestockHold, roundTo500 } from "../src/lib/pricing";

describe("pricing rule engine", () => {
  it("rounds prices to nearest 500 with floor 500", () => {
    expect(roundTo500(10240)).toBe(10000);
    expect(roundTo500(10260)).toBe(10500);
    expect(roundTo500(100)).toBe(500);
  });

  it("flags near-expiry batch and detects below-HPP pricing", () => {
    const decision = evaluateBatch({
      batchId: "b1",
      productId: "p1",
      productName: "Susu UHT Full Cream 1L",
      qty: 20,
      originalPrice: 20000,
      hppUnit: 12000,
      unitsSold7d: 14,
      daysToExpiry: 0,
    });
    expect(decision.eligible).toBe(true);
    expect(decision.discountPct).toBe(60);
    expect(decision.finalPrice).toBe(8000);
    expect(decision.belowHpp).toBe(true);
  });

  it("clamps invalid AI discount through guardrails", () => {
    const results = applyGuardrails(
      [
        {
          batchId: "b2",
          productId: "p2",
          productName: "Cold Brew",
          qty: 10,
          originalPrice: 30000,
          hppUnit: 10000,
          unitsSold7d: 21,
          daysToExpiry: 2,
        },
      ],
      [{ batchId: "b2", discountPct: 95, reason: "Diskon darurat untuk stok mendekati batas." }]
    );
    expect(results).toHaveLength(1);
    expect(results[0].discountPct).toBe(70);
    expect(results[0].finalPrice).toBe(9000);
    expect(results[0].belowHpp).toBe(true);
  });

  it("computes save rate and restock hold accurately", () => {
    const summary = computeSummary([
      { qty: 10, hppUnit: 10000, writeOffAvoided: 60000, selected: true, finalPrice: 12000 },
      { qty: 10, hppUnit: 10000, writeOffAvoided: 40000, selected: false, finalPrice: 8000 },
    ]);
    expect(summary.saveRate).toBe(60);
    expect(summary.hasBelowHpp).toBe(false);
    expect(isRestockHold(30, 7)).toBe(true);
    expect(isRestockHold(10, 7)).toBe(false);
  });
});
