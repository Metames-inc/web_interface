import { fromMajor } from "@/lib/money/money";
import type { AssetId } from "@/types/asset";
import { isoDateTime, ratio } from "@/types/money";
import type { Strategy, StrategyEvent, StrategyId } from "@/types/strategy";
import { daysAgo, minutesAgo } from "../clock";
import { USD } from "./assets";

const sid = (s: string) => s as StrategyId;
const aid = (s: string) => s as AssetId;

/** Three strategies in different lifecycle states (brief 8). All simulated. */
export const strategies: Strategy[] = [
  {
    id: sid("st_nvli_band"),
    status: "active",
    sourceText: "Simulate buying 100 NVLI if it falls to $140 and selling if it reaches $175.",
    spec: {
      title: "NVLI range entry",
      assetId: aid("eq_nvli"),
      conditions: [
        { id: "c1", kind: "price", assetId: aid("eq_nvli"), comparator: "lte", threshold: fromMajor(140, USD), action: "simulate_buy" },
        { id: "c2", kind: "price", assetId: aid("eq_nvli"), comparator: "gte", threshold: fromMajor(175, USD), action: "simulate_sell" },
      ],
      size: { kind: "quantity", quantity: { value: "100" } },
      limits: { maxPositionValue: fromMajor(20000, USD), maxOrders: 2 },
      maxLoss: { kind: "pct", value: ratio(0.08) },
      expiresAt: isoDateTime("2027-02-12T21:00:00.000Z"),
      notifications: { onTrigger: true, onExpiry: true, channel: "in_app" },
    },
    createdAt: daysAgo(9),
    updatedAt: daysAgo(8),
    lastCheckedAt: minutesAgo(4),
    authorization: { method: "typed", typed: "NVLI range entry", at: daysAgo(8) },
    isSimulation: true,
  },
  {
    id: sid("st_hldu_income"),
    status: "completed",
    sourceText: "Simulate adding 300 HLDU when the dividend yield is above 4.5%.",
    spec: {
      title: "HLDU income top-up",
      assetId: aid("eq_hldu"),
      conditions: [
        { id: "c1", kind: "price", assetId: aid("eq_hldu"), comparator: "lte", threshold: fromMajor(63, USD), action: "simulate_buy" },
      ],
      size: { kind: "quantity", quantity: { value: "300" } },
      limits: { maxOrders: 1 },
      maxLoss: { kind: "amount", value: fromMajor(1500, USD) },
      expiresAt: isoDateTime("2026-12-31T21:00:00.000Z"),
      notifications: { onTrigger: true, onExpiry: false, channel: "in_app" },
    },
    createdAt: daysAgo(30),
    updatedAt: daysAgo(12),
    lastCheckedAt: daysAgo(12),
    authorization: { method: "typed", typed: "HLDU income top-up", at: daysAgo(29) },
    isSimulation: true,
  },
  {
    id: sid("st_semk_draft"),
    status: "draft",
    sourceText: "Rotate into the cheapest qualifying emerging-markets fund if volatility drops.",
    spec: {
      title: "EM rotation (draft)",
      assetId: null,
      conditions: [],
      size: { kind: "notional", notional: fromMajor(25000, USD) },
      limits: {},
      maxLoss: null,
      expiresAt: null,
      notifications: { onTrigger: true, onExpiry: true, channel: "in_app" },
    },
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
    isSimulation: true,
  },
];

export const strategyEvents: StrategyEvent[] = [
  { id: "se1", strategyId: sid("st_nvli_band"), from: null, to: "draft", actor: "ai", at: daysAgo(9), note: "Spec drafted from your instruction." },
  { id: "se2", strategyId: sid("st_nvli_band"), from: "draft", to: "validated", actor: "system", at: daysAgo(9), note: "All 7 checks passed." },
  { id: "se3", strategyId: sid("st_nvli_band"), from: "validated", to: "authorized", actor: "user", at: daysAgo(8), note: "Authorized by typed confirmation." },
  { id: "se4", strategyId: sid("st_nvli_band"), from: "authorized", to: "active", actor: "system", at: daysAgo(8), note: "Simulated monitoring started." },
  { id: "se5", strategyId: sid("st_hldu_income"), from: null, to: "draft", actor: "ai", at: daysAgo(30), note: "Spec drafted from your instruction." },
  { id: "se6", strategyId: sid("st_hldu_income"), from: "draft", to: "validated", actor: "system", at: daysAgo(30), note: "All checks passed." },
  { id: "se7", strategyId: sid("st_hldu_income"), from: "validated", to: "authorized", actor: "user", at: daysAgo(29), note: "Authorized by typed confirmation." },
  { id: "se8", strategyId: sid("st_hldu_income"), from: "authorized", to: "active", actor: "system", at: daysAgo(29), note: "Simulated monitoring started." },
  { id: "se9", strategyId: sid("st_hldu_income"), from: "active", to: "triggered", actor: "system", at: daysAgo(12), note: "HLDU closed at USD 62.88, at or below USD 63.00. Simulated buy of 300 recorded." },
  { id: "se10", strategyId: sid("st_hldu_income"), from: "triggered", to: "completed", actor: "system", at: daysAgo(12), note: "Order limit reached (1 of 1)." },
  { id: "se11", strategyId: sid("st_semk_draft"), from: null, to: "draft", actor: "ai", at: daysAgo(1), note: "Spec drafted. 3 items need your input." },
];
