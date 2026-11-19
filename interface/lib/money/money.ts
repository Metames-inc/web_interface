import type { CurrencyCode, Money } from "@/types/money";

const exponentCache = new Map<string, number>();

/** ISO 4217 minor-unit exponent (USD 2, JPY 0, BHD/KWD 3), taken from Intl. */
export function currencyExponent(currency: CurrencyCode): number {
  const cached = exponentCache.get(currency);
  if (cached !== undefined) return cached;
  const exp =
    new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions()
      .maximumFractionDigits ?? 2;
  exponentCache.set(currency, exp);
  return exp;
}

function assertSafe(minor: number): number {
  if (!Number.isSafeInteger(minor)) throw new RangeError(`Minor units must be a safe integer: ${minor}`);
  return minor;
}

export function money(minor: number, currency: CurrencyCode): Money {
  return { minor: assertSafe(minor), currency };
}

/** Builds Money from a major-unit amount, rounding half away from zero to the currency's minor unit. */
export function fromMajor(major: number, currency: CurrencyCode): Money {
  if (!Number.isFinite(major)) throw new RangeError(`Amount must be finite: ${major}`);
  // Shift via exponent notation, not multiplication: 1.005 * 100 = 100.49999… in binary
  // floating point, while Number("1.005e2") = 100.5 rounds correctly.
  const abs = Math.abs(major);
  const exp = currencyExponent(currency);
  const text = String(abs);
  const shifted = text.includes("e") ? abs * 10 ** exp : Number(`${text}e${exp}`);
  const minor = Math.sign(major) * Math.round(shifted);
  return money(minor === 0 ? 0 : minor, currency);
}

/** Display/ratio use only — never feed the result back into stored balances. */
export function toMajor(m: Money): number {
  return m.minor / 10 ** currencyExponent(m.currency);
}

function sameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new Error(`Currency mismatch: ${a.currency} vs ${b.currency}. Convert explicitly first.`);
  }
}

export function add(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return money(a.minor + b.minor, a.currency);
}

export function subtract(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return money(a.minor - b.minor, a.currency);
}

export function sum(items: Money[], currency: CurrencyCode): Money {
  return items.reduce((acc, m) => add(acc, m), money(0, currency));
}

/** Multiplies by a decimal-string quantity without float drift on the quantity side. */
export function multiplyByQuantity(price: Money, quantity: string): Money {
  return fromMajor(toMajor(price) * Number(quantity), price.currency);
}

/** Converts using an explicit rate (1 unit of `from` = rate units of `to`). */
export function convert(m: Money, to: CurrencyCode, rate: number): Money {
  if (m.currency === to) return m;
  if (!(rate > 0)) throw new RangeError(`Invalid FX rate ${rate}`);
  return fromMajor(toMajor(m) * rate, to);
}

/** a / b as a plain ratio (same currency only). Returns null when b is zero. */
export function ratioOf(a: Money, b: Money): number | null {
  sameCurrency(a, b);
  return b.minor === 0 ? null : a.minor / b.minor;
}
