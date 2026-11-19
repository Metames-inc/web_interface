import { isoDateTime, type ISODateTime } from "@/types/money";

/**
 * Fixed "now" for all mock data so screenshots and tests are deterministic.
 * Friday close, 13 Nov 2026 21:00 UTC.
 */
export const MOCK_NOW_ISO: ISODateTime = isoDateTime("2026-11-13T21:00:00.000Z");
export const MOCK_NOW = new Date(MOCK_NOW_ISO);

/** ISO timestamp `minutes` before MOCK_NOW. */
export function minutesAgo(minutes: number): ISODateTime {
  return isoDateTime(new Date(MOCK_NOW.getTime() - minutes * 60_000).toISOString());
}
export function daysAgo(days: number, hourUtc = 21): ISODateTime {
  const d = new Date(MOCK_NOW);
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(hourUtc, 0, 0, 0);
  return isoDateTime(d.toISOString());
}

/** Stale thresholds (Q14). */
export const STALE_AFTER_MINUTES = { market: 15, fundamentals: 24 * 60, news: 6 * 60, valuations: 90 * 24 * 60 } as const;
