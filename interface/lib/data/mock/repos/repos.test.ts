import { describe, expect, it } from "vitest";
import type { AssetId, StrategyId } from "@/types";
import { isoDateTime } from "@/types/money";
import { createMockRepositories } from "..";
import { parseIntentText } from "./strategies";

const repos = createMockRepositories();

describe("mock repositories", () => {
  it("search filters by yield, volatility and currency (prompt 1 shape)", async () => {
    const r = await repos.assets.search({ minYield: 0.04 as never, volatility: ["low"], currencies: ["USD" as never] });
    expect(r.items.length).toBeGreaterThan(0);
    for (const a of r.items) {
      expect(a.currency).toBe("USD");
      expect(a.volatility).toBe("low");
      expect(a.yield!.value).toBeGreaterThanOrEqual(0.04);
    }
  });
  it("compare hides rows that apply to none of the assets", async () => {
    const c = await repos.assets.compare(["eq_nvli", "eq_mrtg", "eq_hldu"] as AssetId[]);
    expect(c.rows.find((r) => r.key === "duration")).toBeUndefined();
    expect(c.rows.find((r) => r.key === "pe")).toBeDefined();
  });
  it("exposures sum to 100%", async () => {
    for (const dim of ["asset_class", "geography", "sector", "currency", "liquidity"] as const) {
      const e = await repos.portfolio.getExposure("pf_sample" as never, dim);
      expect(e.buckets.reduce((a, b) => a + b.weight, 0)).toBeCloseTo(1, 8);
    }
  });
  it("prompt 5 parses to a draft with ambiguity flags and never executes", () => {
    const d = parseIntentText("Buy 100 shares if price reaches $150 and sell at $200.");
    expect(d.spec.assetId).toBeNull();
    expect(d.spec.size).toEqual({ kind: "quantity", quantity: { value: "100" } });
    expect(d.ambiguities.map((a) => a.field)).toEqual(expect.arrayContaining(["assetId", "maxLoss", "expiresAt"]));
  });
  it("full simulated lifecycle writes audit events; wrong confirmation is refused", async () => {
    const draft = parseIntentText("Buy 100 shares if price reaches $150 and sell at $200.", [
      { kind: "asset", assetId: "eq_nvli" as AssetId, label: "NVLI" },
    ]);
    const s = await repos.strategies.saveDraft(draft);
    await repos.strategies.updateSpec(s.id, { maxLoss: { kind: "pct", value: 0.1 as never }, expiresAt: isoDateTime("2027-06-01T00:00:00.000Z") });
    const v = await repos.strategies.validate(s.id);
    expect(v.ok).toBe(true);
    await expect(repos.strategies.authorize(s.id, { method: "typed", typed: "wrong", at: isoDateTime("2026-11-13T21:00:00Z") })).rejects.toThrow();
    const a = await repos.strategies.authorize(s.id, { method: "typed", typed: s.spec.title, at: isoDateTime("2026-11-13T21:00:00Z") });
    expect(a.status).toBe("active");
    expect((await repos.strategies.pause(s.id)).status).toBe("paused");
    expect((await repos.strategies.cancel(s.id)).status).toBe("cancelled");
    const audit = await repos.audit.list({ text: s.spec.title });
    expect(audit.items.map((e) => e.action)).toEqual(expect.arrayContaining(["strategy.validated", "strategy.authorized", "strategy.active", "strategy.paused", "strategy.cancelled"]));
    await expect(repos.strategies.cancel(s.id)).rejects.toThrow(/Illegal/);
  });
  it("cannot edit an active strategy", async () => {
    await expect(repos.strategies.updateSpec("st_nvli_band" as StrategyId, { title: "x" })).rejects.toThrow();
  });
});
