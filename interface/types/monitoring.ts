import type { AssetId } from "./asset";
import type { ISODateTime } from "./money";
import type { SourceId } from "./source";
import type { StrategyId } from "./strategy";

export type AlertId = string & { readonly __alert: true };

export interface WatchItem {
  id: string;
  kind: "strategy" | "watch_condition";
  strategyId?: StrategyId;
  assetId?: AssetId;
  label: string;
  condition: string;
  lastCheckedAt: ISODateTime;
  sourceId: SourceId;
  isSimulation: true;
}

export interface Alert {
  id: AlertId;
  at: ISODateTime;
  severity: "info" | "warning" | "critical";
  title: string;
  body: string;
  acknowledged: boolean;
  strategyId?: StrategyId;
  assetId?: AssetId;
  sourceId: SourceId;
}

export interface FeedFreshness {
  feed: "market" | "fundamentals" | "news" | "valuations";
  lastUpdatedAt: ISODateTime;
  staleAfterMinutes: number;
}
export interface DataFreshness {
  checkedAt: ISODateTime;
  feeds: FeedFreshness[];
}
