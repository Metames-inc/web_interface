import { describe, expect, it } from "vitest";
import { ccy } from "@/types/money";
import { formatAsOf, formatDate, formatDelta, formatMoney, formatNumber, formatPct, formatQuantity, MINUS } from ".";

const USD = ccy("USD");
const JPY = ccy("JPY");
const BHD = ccy("BHD");
const NBSP = " ";

describe("formatMoney", () => {
  it("uses explicit ISO code by default", () => {
    expect(formatMoney({ minor: 123456, currency: USD })).toBe(`USD${NBSP}1,234.56`);
  });
  it("uses U+2212 for negatives, never hyphen-minus", () => {
    const s = formatMoney({ minor: -5000, currency: USD });
    expect(s).toContain(MINUS);
    expect(s).not.toContain("-");
  });
  it("respects currency exponents (JPY 0, BHD 3)", () => {
    expect(formatMoney({ minor: 1500, currency: JPY })).toBe(`JPY${NBSP}1,500`);
    expect(formatMoney({ minor: 1500, currency: BHD })).toBe(`BHD${NBSP}1.500`);
  });
  it("supports compact and symbol display", () => {
    expect(formatMoney({ minor: 1_250_000_00, currency: USD }, { compact: true })).toBe(`USD${NBSP}1.3M`);
    expect(formatMoney({ minor: 99, currency: USD }, { display: "symbol" })).toBe("$0.99");
  });
  it("renders negative zero as zero and missing as em dash", () => {
    expect(formatMoney({ minor: -0, currency: USD })).toBe(`USD${NBSP}0.00`);
    expect(formatMoney(null)).toBe("—");
  });
  it("is locale-aware", () => {
    expect(formatMoney({ minor: 123456, currency: ccy("GBP") }, { locale: "en-GB", display: "symbol" })).toBe("£1,234.56");
  });
});

describe("formatPct", () => {
  it("formats ratios", () => {
    expect(formatPct(0.042)).toBe("4.20%");
    expect(formatPct(-0.0123, { digits: 1 })).toBe(`${MINUS}1.2%`);
  });
  it("guards NaN / Infinity", () => {
    expect(formatPct(Number.NaN)).toBe("—");
    expect(formatPct(Number.POSITIVE_INFINITY)).toBe("—");
  });
});

describe("formatDelta", () => {
  it("always shows a sign and a direction", () => {
    expect(formatDelta({ kind: "pct", value: 0.012 })).toEqual({ text: "+1.20%", direction: "up", srLabel: "up 1.20%" });
    expect(formatDelta({ kind: "pct", value: -0.0045 })).toEqual({
      text: `${MINUS}0.45%`,
      direction: "down",
      srLabel: "down 0.45%",
    });
  });
  it("treats values that round to zero as flat", () => {
    const d = formatDelta({ kind: "pct", value: 0.00001 });
    expect(d.direction).toBe("flat");
    expect(d.text).toBe("0.00%");
  });
  it("formats money deltas", () => {
    const d = formatDelta({ kind: "money", value: { minor: -125000, currency: USD } });
    expect(d.text).toBe(`${MINUS}USD${NBSP}1,250.00`);
    expect(d.direction).toBe("down");
  });
  it("handles missing values", () => {
    expect(formatDelta({ kind: "number", value: undefined }).direction).toBe("unknown");
  });
});

describe("formatNumber / formatQuantity", () => {
  it("formats numbers", () => {
    expect(formatNumber(1234567.891)).toBe("1,234,567.89");
    expect(formatNumber(-3, { digits: 1 })).toBe(`${MINUS}3.0`);
    expect(formatNumber(2_400_000_000, { compact: true })).toBe("2.4B");
  });
  it("formats decimal-string quantities without float loss", () => {
    expect(formatQuantity("12345678.12345678")).toBe("12,345,678.12345678");
    expect(formatQuantity("abc")).toBe("—");
  });
});

describe("formatDate / formatAsOf", () => {
  const now = new Date("2026-11-13T21:00:00Z");
  it("formats with explicit time zone", () => {
    expect(formatDate("2026-11-13T21:00:00Z", { timeZone: "UTC" })).toBe("Nov 13, 2026");
    expect(formatDate("2026-11-13T21:00:00Z", { timeZone: "UTC", style: "datetime" })).toBe("Nov 13, 2026, 09:00 PM UTC");
  });
  it("produces relative + absolute + staleness", () => {
    const a = formatAsOf("2026-11-13T20:48:00Z", { now, timeZone: "UTC", staleAfterMinutes: 15 });
    expect(a.relative).toBe("12 min. ago");
    expect(a.isStale).toBe(false);
    const b = formatAsOf("2026-11-13T20:00:00Z", { now, timeZone: "UTC", staleAfterMinutes: 15 });
    expect(b.isStale).toBe(true);
    expect(b.relative).toBe("1 hr. ago");
  });
  it("handles invalid input", () => {
    expect(formatDate("nope")).toBe("—");
    expect(formatAsOf(undefined, { now }).isStale).toBe(true);
  });
});
