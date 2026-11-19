import type { AssetId } from "@/types/asset";
import type { Alert, AlertId, DataFreshness, WatchItem } from "@/types/monitoring";
import type { StrategyId } from "@/types/strategy";
import { MOCK_NOW_ISO, STALE_AFTER_MINUTES, daysAgo, minutesAgo } from "../clock";
import { SRC } from "./sources";

export const watchItems: WatchItem[] = [
  { id: "w1", kind: "strategy", strategyId: "st_nvli_band" as StrategyId, assetId: "eq_nvli" as AssetId, label: "NVLI range entry", condition: "Price ≤ USD 140.00 or ≥ USD 175.00", lastCheckedAt: minutesAgo(4), sourceId: SRC.market, isSimulation: true },
  { id: "w2", kind: "watch_condition", assetId: "eq_hldu" as AssetId, label: "Halden Utilities yield", condition: "Dividend yield ≥ 5.00%", lastCheckedAt: minutesAgo(9), sourceId: SRC.filings, isSimulation: true },
  { id: "w3", kind: "watch_condition", assetId: "cr_lgl" as AssetId, label: "Ledgerline drawdown", condition: "30-day drawdown ≥ 20%", lastCheckedAt: minutesAgo(48), sourceId: SRC.market, isSimulation: true },
  { id: "w4", kind: "watch_condition", assetId: "re_cqo" as AssetId, label: "Canary Quay occupancy", condition: "Occupancy < 80%", lastCheckedAt: daysAgo(44), sourceId: SRC.valuations, isSimulation: true },
];

export const alerts: Alert[] = [
  { id: "al1" as AlertId, at: minutesAgo(35), severity: "warning", title: "Ledgerline fell 3.1% today", body: "Down 3.12% on the day. Your watch condition (30-day drawdown ≥ 20%) is not met; current 30-day drawdown is 11.4%.", acknowledged: false, assetId: "cr_lgl" as AssetId, sourceId: SRC.market },
  { id: "al2" as AlertId, at: minutesAgo(48), severity: "info", title: "Market data delayed", body: "Digital-asset prices were last updated 48 minutes ago, beyond the 15-minute freshness threshold.", acknowledged: false, sourceId: SRC.market },
  { id: "al3" as AlertId, at: daysAgo(12), severity: "info", title: "'HLDU income top-up' completed", body: "Simulated buy of 300 HLDU at USD 62.88. No real order was placed.", acknowledged: true, strategyId: "st_hldu_income" as StrategyId, assetId: "eq_hldu" as AssetId, sourceId: SRC.market },
];

export const freshness: DataFreshness = {
  checkedAt: MOCK_NOW_ISO,
  feeds: [
    { feed: "market", lastUpdatedAt: minutesAgo(4), staleAfterMinutes: STALE_AFTER_MINUTES.market },
    { feed: "fundamentals", lastUpdatedAt: minutesAgo(6 * 60), staleAfterMinutes: STALE_AFTER_MINUTES.fundamentals },
    { feed: "news", lastUpdatedAt: minutesAgo(52), staleAfterMinutes: STALE_AFTER_MINUTES.news },
    { feed: "valuations", lastUpdatedAt: daysAgo(44), staleAfterMinutes: STALE_AFTER_MINUTES.valuations },
  ],
};
