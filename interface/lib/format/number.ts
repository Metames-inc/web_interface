import { DEFAULT_LOCALE, EM_DASH, isFiniteNumber, joinParts } from "./shared";

export interface NumberFormatOptions {
  locale?: string;
  digits?: number;
  compact?: boolean;
  signDisplay?: "auto" | "always" | "exceptZero" | "never";
}

export function formatNumber(value: number | null | undefined, opts: NumberFormatOptions = {}): string {
  if (!isFiniteNumber(value)) return EM_DASH;
  const { locale = DEFAULT_LOCALE, digits, compact = false, signDisplay = "auto" } = opts;
  const nf = new Intl.NumberFormat(locale, {
    notation: compact ? "compact" : "standard",
    signDisplay,
    ...(digits !== undefined
      ? { minimumFractionDigits: digits, maximumFractionDigits: digits }
      : { maximumFractionDigits: compact ? 1 : 2 }),
  });
  return joinParts(nf.formatToParts(value === 0 ? 0 : value));
}

/** Formats a decimal string exactly (no float conversion) — used for crypto quantities. */
export function formatQuantity(
  value: string | null | undefined,
  opts: { locale?: string; maxDigits?: number } = {},
): string {
  if (value == null || !/^-?\d+(\.\d+)?$/.test(value)) return EM_DASH;
  const { locale = DEFAULT_LOCALE, maxDigits = 8 } = opts;
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: maxDigits });
  // Intl accepts decimal strings exactly (ES2023 Intl.NumberFormat v3).
  return joinParts(nf.formatToParts(value as unknown as number));
}
