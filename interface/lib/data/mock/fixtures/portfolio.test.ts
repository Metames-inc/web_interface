import { describe, expect, it } from "vitest";
import { sum } from "@/lib/money/money";
import { assets } from "./assets";
import { CASH, portfolio, positions } from "./portfolio";

describe("sample portfolio fixture", () => {
  it("has ~15 positions in 4 currencies", () => {
    expect(positions).toHaveLength(15);
    const currencies = new Set(positions.map((p) => p.marketValue.currency));
    expect([...currencies].sort()).toEqual(["AED", "GBP", "SAR", "USD"]);
  });
  it("total = sum of base market values + cash (integer exact)", () => {
    const invested = sum(positions.map((p) => p.marketValueBase), portfolio.baseCurrency);
    expect(portfolio.totalValue.value.minor).toBe(invested.minor + CASH.minor);
  });
  it("weights sum to 1 including cash", () => {
    const w = positions.reduce((a, p) => a + p.weight, 0) + CASH.minor / portfolio.totalValue.value.minor;
    expect(w).toBeCloseTo(1, 10);
  });
  it("covers all six asset classes in the universe with ~30 assets", () => {
    expect(assets.length).toBe(30);
    expect(new Set(assets.map((a) => a.class)).size).toBe(6);
  });
});
