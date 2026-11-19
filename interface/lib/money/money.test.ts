import { describe, expect, it } from "vitest";
import { ccy } from "@/types/money";
import { add, convert, currencyExponent, fromMajor, multiplyByQuantity, ratioOf, sum, toMajor } from "./money";

const USD = ccy("USD");
const GBP = ccy("GBP");

describe("money", () => {
  it("knows ISO exponents", () => {
    expect(currencyExponent(USD)).toBe(2);
    expect(currencyExponent(ccy("JPY"))).toBe(0);
    expect(currencyExponent(ccy("KWD"))).toBe(3);
  });
  it("sums in integer minor units (no 0.1 + 0.2 drift)", () => {
    const total = sum([fromMajor(0.1, USD), fromMajor(0.2, USD)], USD);
    expect(total.minor).toBe(30);
    expect(toMajor(total)).toBe(0.3);
  });
  it("refuses to mix currencies", () => {
    expect(() => add(fromMajor(1, USD), fromMajor(1, GBP))).toThrow(/Currency mismatch/);
  });
  it("rounds half away from zero", () => {
    expect(fromMajor(1.005, USD).minor).toBe(101);
    expect(fromMajor(-1.005, USD).minor).toBe(-101);
  });
  it("converts and multiplies", () => {
    expect(convert(fromMajor(100, GBP), USD, 1.27)).toEqual({ minor: 12700, currency: USD });
    expect(multiplyByQuantity(fromMajor(150.25, USD), "100").minor).toBe(1502500);
  });
  it("ratioOf returns null on zero denominator", () => {
    expect(ratioOf(fromMajor(1, USD), fromMajor(0, USD))).toBeNull();
  });
});
