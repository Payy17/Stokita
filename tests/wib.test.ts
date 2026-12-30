import { describe, expect, it } from "vitest";
import { daysToExpiry, isValidEndsAtTime, sessionState, sessionWindow, wibDateKey } from "../src/lib/wib";

describe("Asia/Jakarta time helpers", () => {
  it("converts UTC boundary accurately to WIB date key", () => {
    const utcLateNight = new Date("2026-12-30T17:30:00Z");
    expect(wibDateKey(utcLateNight)).toBe("2026-12-31");
  });

  it("computes calendar day difference in WIB", () => {
    const now = new Date("2026-12-30T10:00:00Z");
    const expiresTomorrow = new Date("2026-12-31T01:00:00Z");
    expect(daysToExpiry(expiresTomorrow, now)).toBe(1);
  });

  it("builds session window and resolves UPCOMING / LIVE / CLOSED", () => {
    const window = sessionWindow("2026-12-30", "21:30");
    expect(sessionState(new Date("2026-12-30T08:59:59Z"), window)).toBe("UPCOMING");
    expect(sessionState(new Date("2026-12-30T09:00:00Z"), window)).toBe("LIVE");
    expect(sessionState(new Date("2026-12-30T14:31:00Z"), window)).toBe("CLOSED");
  });

  it("validates endsAt time range", () => {
    expect(isValidEndsAtTime("16:30")).toBe(true);
    expect(isValidEndsAtTime("23:59")).toBe(true);
    expect(isValidEndsAtTime("15:00")).toBe(false);
    expect(isValidEndsAtTime("24:00")).toBe(false);
  });
});
