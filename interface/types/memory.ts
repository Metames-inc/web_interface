import type { ISODateTime } from "./money";

export type MemoryItemId = string & { readonly __memory: true };

export const MEMORY_CATEGORIES = [
  "goals_profile",
  "risk_preferences",
  "holdings_context",
  "decisions_rationale",
  "interests",
  "behavioural_patterns",
] as const;
export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];

export type MemoryOrigin = "stated" | "derived";

export interface MemoryItem {
  id: MemoryItemId;
  category: MemoryCategory;
  content: string;
  origin: MemoryOrigin;
  /** For derived items: what activity it was derived from. */
  derivedFrom?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  useCount: number;
  lastUsedAt?: ISODateTime;
  enabled: boolean;
}

export interface NewStatedMemoryItem {
  category: MemoryCategory;
  content: string;
}

export interface MemoryConsent {
  memoryEnabled: boolean;
  deriveFromActivity: boolean;
  usePortfolioData: boolean;
}
