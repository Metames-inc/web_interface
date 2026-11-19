import type { ISODateTime } from "./money";

export type SourceId = string & { readonly __source: true };

export type SourceKind = "market_data" | "filing" | "news" | "model" | "user" | "valuation";

export interface Source {
  id: SourceId;
  name: string;
  kind: SourceKind;
  description: string;
  url?: string;
  licenseNote?: string;
  /** All MVP sources are sample data. Real feeds set this to false. */
  isSample: boolean;
}

/** Every displayed data point carries provenance at the type level (brief 2). */
export interface Sourced<T> {
  value: T;
  sourceId: SourceId;
  asOf: ISODateTime;
}
