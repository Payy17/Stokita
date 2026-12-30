import { TZDate } from "@date-fns/tz";
import { differenceInCalendarDays, format } from "date-fns";

export const WIB_ZONE = "Asia/Jakarta";
export const DEFAULT_ENDS_AT_TIME = "21:00";

export type SessionState = "UPCOMING" | "LIVE" | "CLOSED";

export function nowWib(instant: Date | number = Date.now()): TZDate {
  return new TZDate(typeof instant === "number" ? instant : instant.getTime(), WIB_ZONE);
}

export function wibDateKey(instant: Date | number = Date.now()): string {
  return format(nowWib(instant), "yyyy-MM-dd");
}

export function daysToExpiry(expiresAt: Date, now: Date = new Date()): number {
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
  const current = now.getTime();
  if (current < window.releaseAt.getTime()) return "UPCOMING";
  if (current <= window.endsAt.getTime()) return "LIVE";
  return "CLOSED";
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
