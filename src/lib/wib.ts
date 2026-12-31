import { TZDate } from "@date-fns/tz";
import { differenceInCalendarDays, format } from "date-fns";

export const WIB_ZONE = "Asia/Jakarta";
export const DEFAULT_ENDS_AT_TIME = "21:00";
export const NO_EXPIRY_DAYS = 999;

export type SessionState = "UPCOMING" | "LIVE" | "CLOSED";

export interface PublicSessionInfo {
  draftId: string;
  promoDate: string;
  releaseAt: string;
  endsAt: string;
  state: SessionState;
}

export function nowWib(instant: Date | number = Date.now()): TZDate {
  return new TZDate(typeof instant === "number" ? instant : instant.getTime(), WIB_ZONE);
}

export function wibDateKey(instant: Date | number = Date.now()): string {
  return format(nowWib(instant), "yyyy-MM-dd");
}

export function daysToExpiry(expiresAt: Date | null | undefined, now: Date = new Date()): number {
  if (!expiresAt || Number.isNaN(expiresAt.getTime())) return NO_EXPIRY_DAYS;
  const expWib = nowWib(expiresAt);
  const todayWib = nowWib(now);
  const diff = differenceInCalendarDays(
    new TZDate(expWib.getFullYear(), expWib.getMonth(), expWib.getDate(), 0, 0, 0, WIB_ZONE),
    new TZDate(todayWib.getFullYear(), todayWib.getMonth(), todayWib.getDate(), 0, 0, 0, WIB_ZONE)
  );
  return Math.max(0, diff);
}

export function isValidEndsAtTime(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return false;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return false;
  const totalMinutes = hour * 60 + minute;
  return totalMinutes >= 16 * 60 + 30 && totalMinutes <= 23 * 60 + 59;
}

export function isFullDayDailyWindow(window: { releaseAt: Date; endsAt: Date }): boolean {
  const rel = nowWib(window.releaseAt);
  const end = nowWib(window.endsAt);
  return rel.getHours() === 0 && rel.getMinutes() === 0 && end.getHours() === 23 && end.getMinutes() === 59;
}

export function normalizeActiveSessionWindow(
  window: { releaseAt: Date; endsAt: Date },
  now: Date = new Date()
): { releaseAt: Date; endsAt: Date } {
  if (!isFullDayDailyWindow(window)) return window;
  const today = nowWib(now);
  const y = today.getFullYear();
  const m = today.getMonth();
  const d = today.getDate();
  return {
    releaseAt: new Date(new TZDate(y, m, d, 0, 0, 0, WIB_ZONE).getTime()),
    endsAt: new Date(new TZDate(y, m, d, 23, 59, 59, WIB_ZONE).getTime()),
  };
}

export function sessionWindow(
  promoDate: string,
  endsAtTime: string = DEFAULT_ENDS_AT_TIME
): { releaseAt: Date; endsAt: Date } {
  const [year, month, day] = promoDate.split("-").map(Number);
  const safeTime = isValidEndsAtTime(endsAtTime) ? endsAtTime : DEFAULT_ENDS_AT_TIME;
  const [endHour, endMinute] = safeTime.split(":").map(Number);
  const releaseWib = new TZDate(year, month - 1, day, 16, 0, 0, WIB_ZONE);
  const endsWib = new TZDate(year, month - 1, day, endHour, endMinute, 59, WIB_ZONE);
  return {
    releaseAt: new Date(releaseWib.getTime()),
    endsAt: new Date(endsWib.getTime()),
  };
}

export function sessionState(
  now: Date,
  window: { releaseAt: Date; endsAt: Date }
): SessionState {
  const normalized = normalizeActiveSessionWindow(window, now);
  const current = now.getTime();
  if (current < normalized.releaseAt.getTime()) return "UPCOMING";
  if (current <= normalized.endsAt.getTime()) return "LIVE";
  return "CLOSED";
}

export function formatCountdownMs(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const hh = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const ss = String(totalSec % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export function resolveSessionDisplay(
  session: { releaseAt: string; endsAt: string } | null,
  nowMs: number = Date.now()
): {
  state: SessionState;
  badge: string;
  headline: string;
  countdownLabel: string;
  countdownText: string;
  windowText: string;
} {
  if (!session) {
    const today = wibDateKey(nowMs);
    const nextWindow = sessionWindow(today, DEFAULT_ENDS_AT_TIME);
    const current = new Date(nowMs);
    const st = sessionState(current, nextWindow);
    const targetIso =
      st === "UPCOMING"
        ? nextWindow.releaseAt.toISOString()
        : new Date(nextWindow.releaseAt.getTime() + 86_400_000).toISOString();
    return {
      state: "UPCOMING",
      badge: "Segera dibuka",
      headline: "Promo Dibuka Pukul 16:00 WIB",
      countdownLabel: "Sesi 16:00 WIB dibuka dalam",
      countdownText: formatCountdownMs(targetIso, nowMs),
      windowText: "16:00 – 21:00 WIB",
    };
  }

  const now = new Date(nowMs);
  const normalized = normalizeActiveSessionWindow(
    { releaseAt: new Date(session.releaseAt), endsAt: new Date(session.endsAt) },
    now
  );
  const st = sessionState(now, normalized);
  const windowText = `${formatWibTime(normalized.releaseAt)} – ${formatWibTime(normalized.endsAt)}`;

  if (st === "UPCOMING") {
    return {
      state: "UPCOMING",
      badge: "Segera dibuka",
      headline: `Promo Dibuka ${formatWibTime(normalized.releaseAt)}`,
      countdownLabel: "Sesi dibuka dalam",
      countdownText: formatCountdownMs(normalized.releaseAt.toISOString(), nowMs),
      windowText,
    };
  }
  if (st === "LIVE") {
    return {
      state: "LIVE",
      badge: "Sedang berlangsung",
      headline: "Promo Sedang Berlangsung",
      countdownLabel: "Sesi aktif, ditutup dalam",
      countdownText: formatCountdownMs(normalized.endsAt.toISOString(), nowMs),
      windowText,
    };
  }
  return {
    state: "CLOSED",
    badge: "Sesi selesai",
    headline: "Sesi Promo Hari Ini Ditutup",
    countdownLabel: "Sesi berikutnya dibuka besok",
    countdownText: "00:00:00",
    windowText,
  };
}

export function formatWibTime(date: Date): string {
  return `${format(nowWib(date), "HH:mm")} WIB`;
}

export function formatWibDateTime(date: Date): string {
  return `${format(nowWib(date), "dd/MM/yyyy HH:mm")} WIB`;
}

export function formatWibInputTime(date: Date): string {
  return format(nowWib(date), "HH:mm");
}
