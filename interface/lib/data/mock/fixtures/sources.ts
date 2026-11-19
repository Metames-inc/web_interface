import type { Source, SourceId } from "@/types/source";

const sid = (s: string) => s as SourceId;

export const SRC = {
  market: sid("src_market"),
  filings: sid("src_filings"),
  news: sid("src_news"),
  model: sid("src_model"),
  user: sid("src_user"),
  valuations: sid("src_valuations"),
  privateMarkets: sid("src_private"),
  fx: sid("src_fx"),
  ledger: sid("src_ledger"),
} as const;

export const sources: Source[] = [
  { id: SRC.market, name: "Sample Market Data", kind: "market_data", description: "End-of-day prices, volumes and volatility for listed instruments.", licenseNote: "Fictional sample dataset for the MVP. Not live, not redistributable.", isSample: true },
  { id: SRC.filings, name: "Sample Filings Library", kind: "filing", description: "Annual and interim reports, prospectuses and fund factsheets.", isSample: true },
  { id: SRC.news, name: "Sample Newswire", kind: "news", description: "Company news, corporate actions and rating changes.", isSample: true },
  { id: SRC.model, name: "AssetsAI Analytics (simulated)", kind: "model", description: "Derived metrics: exposures, risk scores and comparisons computed from the other sources.", isSample: true },
  { id: SRC.user, name: "Your input", kind: "user", description: "Information you provided during onboarding or in settings.", isSample: true },
  { id: SRC.valuations, name: "Sample Valuation Panel", kind: "valuation", description: "Appraisal-based estimates for real estate. Updated quarterly.", isSample: true },
  { id: SRC.privateMarkets, name: "Sample Private Markets Database", kind: "filing", description: "Funding rounds, investors and headcount for private companies.", isSample: true },
  { id: SRC.fx, name: "Sample FX Reference Rates", kind: "market_data", description: "Daily reference exchange rates used for base-currency conversion.", isSample: true },
  { id: SRC.ledger, name: "Simulated Portfolio Ledger", kind: "model", description: "Positions and transactions in your simulated account.", isSample: true },
];
