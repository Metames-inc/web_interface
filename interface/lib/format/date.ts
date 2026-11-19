import { DEFAULT_LOCALE, EM_DASH } from "./shared";

export interface DateFormatOptions {
  locale?: string;
  timeZone?: string;
  style?: "date" | "datetime" | "time" | "month";
}

function parse(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(iso: string | null | undefined, opts: DateFormatOptions = {}): string {
  const d = parse(iso);
  if (!d) return EM_DASH;
  const { locale = DEFAULT_LOCALE, timeZone, style = "date" } = opts;
  const tz = timeZone ? { timeZone } : {};
  const map: Record<NonNullable<DateFormatOptions["style"]>, Intl.DateTimeFormatOptions> = {
    date: { year: "numeric", month: "short", day: "numeric" },
    month: { year: "numeric", month: "short" },
    time: { hour: "2-digit", minute: "2-digit", timeZoneName: "short" },
    datetime: {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    },
  };
  return new Intl.DateTimeFormat(locale, { ...map[style], ...tz }).format(d);
}

export interface FormattedAsOf {
  /** "12 min ago" */
  relative: string;
  /** "Nov 13, 2026, 09:00 PM UTC" — explicit time zone (Q11). */
  absolute: string;
  isStale: boolean;
  /** For <time dateTime>. */
  iso: string;
}

const RELATIVE_STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["second", 60],
  ["minute", 60],
  ["hour", 24],
  ["day", 7],
  ["week", 4.345],
  ["month", 12],
  ["year", Number.POSITIVE_INFINITY],
];

export function formatAsOf(
  iso: string | null | undefined,
  opts: { now: Date; locale?: string; timeZone?: string; staleAfterMinutes?: number },
): FormattedAsOf {
  const d = parse(iso);
  if (!d) return { relative: EM_DASH, absolute: EM_DASH, isStale: true, iso: "" };
  const { now, locale = DEFAULT_LOCALE, timeZone, staleAfterMinutes } = opts;
  const diffSec = (d.getTime() - now.getTime()) / 1000;
  let value = diffSec;
  let unit: Intl.RelativeTimeFormatUnit = "second";
  for (const [u, step] of RELATIVE_STEPS) {
    unit = u;
    if (Math.abs(value) < step) break;
    value /= step;
  }
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  const relative = Math.abs(diffSec) < 45 ? "just now" : rtf.format(Math.round(value), unit);
  const ageMinutes = (now.getTime() - d.getTime()) / 60000;
  return {
    relative,
    absolute: formatDate(iso, { locale, style: "datetime", ...(timeZone ? { timeZone } : {}) }),
    isStale: staleAfterMinutes !== undefined && ageMinutes > staleAfterMinutes,
    iso: d.toISOString(),
  };
}
