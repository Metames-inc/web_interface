import type { CurrencyCode, ISODate, ISODateTime, Money, Quantity, Ratio } from "./money";
import type { SourceId, Sourced } from "./source";

export type AssetId = string & { readonly __asset: true };

export const ASSET_CLASSES = [
  "equity",
  "etf",
  "bond",
  "crypto",
  "private_company",
  "real_estate",
] as const;
export type AssetClass = (typeof ASSET_CLASSES)[number];

export type Jurisdiction = "US" | "UK" | "DE" | "FR" | "AE" | "SA" | "EU" | "OTHER";
/** Jurisdictions with compliance and tax rules in this version (owner decision, D25). */
export const SUPPORTED_JURISDICTIONS = ["US", "UK", "DE", "FR", "AE"] as const;
export type SupportedJurisdiction = (typeof SUPPORTED_JURISDICTIONS)[number];
export const JURISDICTION_LABEL: Record<Jurisdiction, string> = { US: "United States", UK: "United Kingdom", DE: "Germany", FR: "France", AE: "United Arab Emirates", SA: "Saudi Arabia", EU: "European Union (other)", OTHER: "Other" };
export type Region = "North America" | "Europe" | "Middle East" | "Asia Pacific" | "Global";
export type VolatilityBucket = "low" | "moderate" | "high";

export interface Identifier {
  kind: "ticker" | "isin" | "internal";
  value: string;
}

interface AssetBase {
  id: AssetId;
  name: string;
  identifier: Identifier;
  market?: string;
  region: Region;
  country: Jurisdiction;
  currency: CurrencyCode;
  asOf: ISODateTime;
  sourceIds: SourceId[];
  isSample: true;
  description: string;
  /** Jurisdictions where this asset is out of coverage (onboarding residency, Q10). */
  restrictedIn?: Jurisdiction[];
}

export interface EquityAsset extends AssetBase {
  class: "equity";
  equity: {
    price: Sourced<Money>;
    change1d: Sourced<Ratio>;
    marketCap: Sourced<Money>;
    peRatio?: Sourced<number>;
    dividendYield?: Sourced<Ratio>;
    volatility30d: Sourced<Ratio>;
    sector: string;
    revenueTtm?: Sourced<Money>;
    netMargin?: Sourced<Ratio>;
  };
}

export interface EtfAsset extends AssetBase {
  class: "etf";
  etf: {
    nav: Sourced<Money>;
    change1d: Sourced<Ratio>;
    expenseRatio: Sourced<Ratio>;
    aum: Sourced<Money>;
    distributionYield?: Sourced<Ratio>;
    volatility30d: Sourced<Ratio>;
    holdingsCount: number;
    focus: string;
  };
}

export interface BondAsset extends AssetBase {
  class: "bond";
  bond: {
    cleanPrice: Sourced<Money>; // per 100 nominal
    change1d: Sourced<Ratio>;
    coupon: Ratio;
    yieldToMaturity: Sourced<Ratio>;
    maturity: ISODate;
    duration: Sourced<number>;
    rating?: Sourced<string>;
    issuerType: "sovereign" | "corporate" | "sukuk";
    issuer: string;
  };
}

export interface CryptoAsset extends AssetBase {
  class: "crypto";
  crypto: {
    price: Sourced<Money>;
    change1d: Sourced<Ratio>;
    volume24h: Sourced<Money>;
    marketCap: Sourced<Money>;
    volatility30d: Sourced<Ratio>;
    circulatingSupply?: Sourced<Quantity>;
  };
}

export interface PrivateCompanyAsset extends AssetBase {
  class: "private_company";
  privateCo: {
    lastValuation?: Sourced<Money>;
    lastRound: string;
    lastRoundDate: ISODate;
    stage: "Seed" | "Series A" | "Series B" | "Series C" | "Growth";
    sector: string;
    investors: string[];
    employees?: Sourced<number>;
  };
}

export interface RealEstateAsset extends AssetBase {
  class: "real_estate";
  realEstate: {
    estimatedValue: Sourced<Money>;
    propertyType: "Office" | "Logistics" | "Residential" | "Retail" | "Mixed";
    location: string;
    capRate?: Sourced<Ratio>;
    occupancy?: Sourced<Ratio>;
    valuationMethod: string;
  };
}

/** Discriminated union by `class` (brief 6.3). Exhaustive switches must use assertNever. */
export type Asset =
  | EquityAsset
  | EtfAsset
  | BondAsset
  | CryptoAsset
  | PrivateCompanyAsset
  | RealEstateAsset;

export type AssetOf<C extends AssetClass> = Extract<Asset, { class: C }>;

export interface AssetSummary {
  id: AssetId;
  class: AssetClass;
  name: string;
  identifier: Identifier;
  region: Region;
  currency: CurrencyCode;
  /** Headline value (price / NAV / valuation) with provenance. */
  headline: Sourced<Money>;
  change1d?: Sourced<Ratio>;
  yield?: Sourced<Ratio>;
  volatility?: VolatilityBucket;
  isSample: true;
}

export type RelationshipKind = "competitor" | "supplier" | "customer" | "investor" | "subsidiary" | "peer";
export interface AssetRelationship {
  kind: RelationshipKind;
  targetName: string;
  targetAssetId?: AssetId;
  note: string;
  sourceId: SourceId;
  asOf: ISODateTime;
}

export interface AssetEvent {
  id: string;
  assetId: AssetId;
  kind: "earnings" | "filing" | "news" | "corporate_action" | "rating";
  title: string;
  summary: string;
  at: ISODateTime;
  sourceId: SourceId;
}

export interface TimePoint {
  t: ISODate;
  v: number; // close in major units of the series currency; rendered via formatters only
}
export interface TimeSeries {
  assetId: AssetId;
  currency: CurrencyCode;
  points: TimePoint[];
}
export type SeriesRange = "1M" | "3M" | "1Y";

export interface AssetQuery {
  text?: string;
  classes?: AssetClass[];
  regions?: Region[];
  currencies?: CurrencyCode[];
  minYield?: Ratio;
  volatility?: VolatilityBucket[];
}

export interface ComparisonRow {
  key: string;
  label: string;
  unit?: string;
  values: (Sourced<Money> | Sourced<Ratio> | Sourced<number> | Sourced<string> | null)[];
  /** Index of the value that differs materially, if any (highlighted with text, not colour only). */
  notableIndex?: number;
  valueKind: "money" | "ratio" | "number" | "text";
}
export interface Comparison {
  assetIds: AssetId[];
  rows: ComparisonRow[];
  normalizationNotes: string[];
}
