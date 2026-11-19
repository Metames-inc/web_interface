import { DEFAULT_LOCALE, EM_DASH, isFiniteNumber, joinParts } from "./shared";

export interface PctFormatOptions {
  locale?: string;
  digits?: number;
  signDisplay?: "auto" | "always" | "exceptZero";
}

/** `value` is a ratio: 0.042 → "4.20%". */
export function formatPct(value: number | null | undefined, opts: PctFormatOptions = {}): string {
  if (!isFiniteNumber(value)) return EM_DASH;
  const { locale = DEFAULT_LOCALE, digits = 2, signDisplay = "auto" } = opts;
  const nf = new Intl.NumberFormat(locale, {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay,
  });
  return joinParts(nf.formatToParts(value === 0 ? 0 : value));
}
