import type { Money } from "@/types/money";
import { currencyExponent, toMajor } from "../money/money";
import { DEFAULT_LOCALE, EM_DASH, joinParts } from "./shared";

export interface MoneyFormatOptions {
  locale?: string;
  compact?: boolean;
  /** "code" (default) shows the explicit ISO code — required in multi-currency contexts (brief 4.5). */
  display?: "code" | "symbol";
  signDisplay?: "auto" | "always" | "exceptZero";
}

/**
 * DEVIATION from the brief's `formatMoney(value, currency, opts)`: the currency travels
 * inside `Money`, so a value can never be formatted with the wrong currency.
 */
export function formatMoney(value: Money | null | undefined, opts: MoneyFormatOptions = {}): string {
  if (!value) return EM_DASH;
  const { locale = DEFAULT_LOCALE, compact = false, display = "code", signDisplay = "auto" } = opts;
  const exp = currencyExponent(value.currency);
  const nf = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: value.currency,
    currencyDisplay: display === "code" ? "code" : "narrowSymbol",
    notation: compact ? "compact" : "standard",
    signDisplay,
    ...(compact ? { maximumFractionDigits: 1 } : { minimumFractionDigits: exp, maximumFractionDigits: exp }),
  });
  const major = toMajor(value);
  return joinParts(nf.formatToParts(major === 0 ? 0 : major));
}
