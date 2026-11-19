import { describe, expect, it } from "vitest";
import { fromMajor } from "@/lib/money/money";
import type { AssetId } from "@/types/asset";
import { ccy, isoDateTime, ratio } from "@/types/money";
import type { StrategySpec } from "@/types/strategy";
import { canTransition, isTerminal } from "./machine";
import { validateSpec } from "./validate";

const USD = ccy("USD");
const now = isoDateTime("2026-11-13T21:00:00.000Z");
const asset = "eq_nvli" as AssetId;

const good: StrategySpec = {
  title: "t",
  assetId: asset,
  conditions: [
    { id: "a", kind: "price", assetId: asset, comparator: "gte", threshold: fromMajor(150, USD), action: "simulate_buy" },
    { id: "b", kind: "price", assetId: asset, comparator: "gte", threshold: fromMajor(200, USD), action: "simulate_sell" },
  ],
  size: { kind: "quantity", quantity: { value: "100" } },
  limits: {},
  maxLoss: { kind: "pct", value: ratio(0.1) },
  expiresAt: isoDateTime("2027-01-01T00:00:00.000Z"),
  notifications: { onTrigger: true, onExpiry: true, channel: "in_app" },
};

describe("strategy machine", () => {
  it("never lets a draft jump to active", () => {
    expect(canTransition("draft", "active")).toBe(false);
    expect(canTransition("draft", "authorized")).toBe(false);
  });
  it("allows cancel from every non-terminal state", () => {
    for (const s of ["draft", "validated", "authorized", "active", "paused", "triggered"] as const) {
      expect(canTransition(s, "cancelled")).toBe(true);
    }
  });
  it("treats completed/cancelled/expired as terminal", () => {
    expect(isTerminal("completed") && isTerminal("cancelled") && isTerminal("expired")).toBe(true);
  });
});

describe("validateSpec", () => {
  it("passes a complete spec", () => {
    expect(validateSpec(good, now).ok).toBe(true);
  });
  it("is deterministic", () => {
    expect(validateSpec(good, now)).toEqual(validateSpec(good, now));
  });
  it("fails missing asset, max loss and expiry with explanations", () => {
    const r = validateSpec({ ...good, assetId: null, maxLoss: null, expiresAt: null }, now);
    expect(r.ok).toBe(false);
    const failed = r.checks.filter((c) => c.status === "fail").map((c) => c.id);
    expect(failed).toEqual(expect.arrayContaining(["asset", "maxLoss", "expiry"]));
    expect(r.checks.every((c) => c.explanation.length > 0)).toBe(true);
  });
  it("flags exit below entry", () => {
    const bad = { ...good, conditions: [good.conditions[0]!, { ...good.conditions[1]!, threshold: fromMajor(120, USD) }] };
    expect(validateSpec(bad, now).checks.find((c) => c.id === "order")?.status).toBe("fail");
  });
});
