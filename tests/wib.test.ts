import { describe, expect, it } from "vitest";
import {
  daysToExpiry,
  isValidEndsAtTime,
  resolveSessionDisplay,
  sessionState,
  sessionWindow,
  wibDateKey,
} from "../src/lib/wib";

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

  it("keeps full-day 00:00-23:59 WIB session LIVE across midnight boundaries", () => {
    const prevDayDemoSession = {
      releaseAt: "2026-12-30T17:00:00.000Z",
      endsAt: "2026-12-31T16:59:59.000Z",
    };

    const at0030WibNextDay = new Date("2026-12-31T17:30:00.000Z").getTime();
    const earlyDisplay = resolveSessionDisplay(prevDayDemoSession, at0030WibNextDay);
    expect(earlyDisplay.state).toBe("LIVE");
    expect(earlyDisplay.badge).toBe("Sedang berlangsung");
    expect(earlyDisplay.countdownText).toBe("23:29:59");

    const at2359WibNextDay = new Date("2027-01-01T16:59:00.000Z").getTime();
    const lateDisplay = resolveSessionDisplay(prevDayDemoSession, at2359WibNextDay);
    expect(lateDisplay.state).toBe("LIVE");
    expect(lateDisplay.countdownText).toBe("00:00:59");
  });

  it("validates endsAt time range", () => {
    expect(isValidEndsAtTime("16:30")).toBe(true);
    expect(isValidEndsAtTime("23:59")).toBe(true);
    expect(isValidEndsAtTime("15:00")).toBe(false);
    expect(isValidEndsAtTime("24:00")).toBe(false);
  });
});
