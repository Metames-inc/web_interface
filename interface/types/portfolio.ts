import type { AssetClass, AssetId } from "./asset";
import type { CurrencyCode, ISODateTime, Money, Quantity, Ratio } from "./money";
import type { SourceId, Sourced } from "./source";

export type PortfolioId = string & { readonly __portfolio: true };
export type AccountId = string & { readonly __account: true };

export interface Account {
  id: AccountId;
  name: string;
  /** "linked" accounts are a read-only placeholder in the MVP ("coming soon"). */
  mode: "simulated" | "linked_placeholder";
  institution?: string;
}

export interface Position {
  id: string;
  accountId: AccountId;
  assetId: AssetId;
  assetClass: AssetClass;
  name: string;
  symbol: string;
  quantity: Quantity;
  price: Sourced<Money>;
  marketValue: Money; // local currency
  marketValueBase: Money; // portfolio base currency
  costBasisBase: Money;
  weight: Ratio;
  change1d: Ratio;
  unrealizedPnlBase: Money;
  unrealizedPnlPct: Ratio;
}

export interface Portfolio {
  id: PortfolioId;
  name: string;
  baseCurrency: CurrencyCode;
  accounts: Account[];
  totalValue: Sourced<Money>;
  cash: Sourced<Money>;
  dayChange: Money;
  dayChangePct: Ratio;
  totalChange: Money;
  totalChangePct: Ratio;
  asOf: ISODateTime;
  isSample: true;
}

export interface PortfolioSummary {
  id: PortfolioId;
  name: string;
  baseCurrency: CurrencyCode;
  totalValue: Money;
  asOf: ISODateTime;
}

export type ExposureDimension = "asset_class" | "geography" | "sector" | "currency" | "liquidity";

export interface ExposureBucket {
  key: string;
  label: string;
  value: Money;
  weight: Ratio;
}
export interface Exposure {
  dimension: ExposureDimension;
  buckets: ExposureBucket[];
  /** Concentration warnings: any bucket above threshold. */
  warnings: { bucketKey: string; threshold: Ratio; message: string }[];
  sourceId: SourceId;
  asOf: ISODateTime;
}

export type RiskSeverity = "low" | "medium" | "high";
export interface PortfolioRisk {
  id: string;
  title: string;
  plainLanguage: string;
  severity: RiskSeverity;
  methodology: string;
  dataPoints: { label: string; value: string; sourceId: SourceId; asOf: ISODateTime }[];
}

export interface Transaction {
  id: string;
  accountId: AccountId;
  assetId?: AssetId;
  kind: "simulated_buy" | "simulated_sell" | "deposit" | "dividend" | "fee";
  amount: Money;
  quantity?: Quantity;
  at: ISODateTime;
  note?: string;
}

export interface FxRate {
  base: CurrencyCode;
  quote: CurrencyCode;
  rate: number; // 1 base = rate quote
  asOf: ISODateTime;
  sourceId: SourceId;
}

export interface PerformancePoint {
  t: string; // ISO date
  portfolio: number; // index, 100 = start
  benchmark: number;
}
export interface Performance {
  portfolioId: PortfolioId;
  benchmarkName: string;
  points: PerformancePoint[];
  sourceId: SourceId;
  asOf: ISODateTime;
}
