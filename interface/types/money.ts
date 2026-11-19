/**
 * Financial primitives. Money is stored as INTEGER minor units plus an ISO 4217 code
 * (decision F8 / Q9) so sums never accumulate binary floating-point error.
 * Quantities are decimal strings (crypto needs > 15 significant digits).
 */
declare const brand: unique symbol;
type Brand<T, B extends string> = T & { readonly [brand]: B };

export type CurrencyCode = Brand<string, "ISO4217">;
export const ccy = (code: string): CurrencyCode => {
  if (!/^[A-Z]{3}$/.test(code)) throw new Error(`Invalid ISO 4217 code: ${code}`);
  return code as CurrencyCode;
};

export interface Money {
  readonly minor: number; // safe integer, minor units (cents, fils, halalas…)
  readonly currency: CurrencyCode;
}

export interface Quantity {
  readonly value: string; // decimal string, e.g. "0.00412500"
}

/** 0.042 means 4.2 %. Only formatters turn it into text. */
export type Ratio = Brand<number, "Ratio">;
export const ratio = (n: number): Ratio => n as Ratio;

export type ISODateTime = Brand<string, "ISODateTime">;
export type ISODate = Brand<string, "ISODate">;
export const isoDateTime = (s: string): ISODateTime => s as ISODateTime;
export const isoDate = (s: string): ISODate => s as ISODate;
