import type { AssetId } from "./asset";
import type { ISODateTime } from "./money";
import type { PortfolioId } from "./portfolio";
import type { MemoryItemId } from "./memory";
import type { SourceId } from "./source";
import type { StrategyId, StrategySpecDraft } from "./strategy";
import type { OrderQuote, OrderRequest } from "./trading";
import type { EligibilityResult } from "./compliance";
import type { Money } from "./money";

export type ThreadId = string & { readonly __thread: true };

/** What a page or widget hands to the assistant (ContextChip / AskAboutThis). */
export type ContextRef =
  | { kind: "asset"; assetId: AssetId; label: string }
  | { kind: "portfolio"; portfolioId: PortfolioId; label: string; slice?: string }
  | { kind: "strategy"; strategyId: StrategyId; label: string }
  | { kind: "comparison"; assetIds: AssetId[]; label: string }
  | { kind: "view"; route: string; label: string };

export type Confidence = "low" | "medium" | "high";

interface BlockBase {
  id: string;
}
export type AIBlock =
  | (BlockBase & { type: "summary"; text: string })
  | (BlockBase & { type: "fact"; items: { text: string; sourceId: SourceId; asOf: ISODateTime }[] })
  | (BlockBase & { type: "analysis"; text: string })
  | (BlockBase & { type: "inference"; text: string; confidence: Confidence; reason: string })
  | (BlockBase & {
      type: "suggestion";
      items: {
        label: string;
        action: "open_compare" | "draft_strategy" | "add_watchlist" | "open_asset" | "navigate";
        assetIds?: AssetId[];
        href?: string;
      }[];
    })
  | (BlockBase & { type: "asset_card"; assetId: AssetId })
  | (BlockBase & { type: "comparison"; assetIds: AssetId[] })
  | (BlockBase & {
      type: "chart";
      title: string;
      units: string;
      series: { kind: "asset"; assetId: AssetId; range: "1M" | "3M" | "1Y" } | { kind: "portfolio_vs_benchmark"; portfolioId: PortfolioId };
    })
  | (BlockBase & { type: "exposure"; portfolioId: PortfolioId; dimension: string })
  | (BlockBase & { type: "strategy_draft"; draft: StrategySpecDraft })
  | (BlockBase & { type: "notice"; tone: "partial" | "out_of_coverage"; text: string })
  /** Action drafts: the assistant prepares, the user confirms in the UI (D36). */
  | (BlockBase & { type: "order_draft"; request: OrderRequest; quote: OrderQuote })
  | (BlockBase & { type: "payout_draft"; amount: Money })
  | (BlockBase & { type: "tax_estimate"; assetId: AssetId; amount: number; kind: "capital_gain" | "dividend" })
  | (BlockBase & { type: "eligibility"; assetId: AssetId; result: EligibilityResult })
  | (BlockBase & { type: "kyc_status" });

export interface ContextUsed {
  portfolio?: { portfolioId: PortfolioId; fields: string[] };
  memoryItemIds: MemoryItemId[];
  sourceIds: SourceId[];
  contextRefs: ContextRef[];
}

export type MessageOutcome = "complete" | "partial" | "insufficient_evidence" | "out_of_coverage" | "error";

export interface AIMessage {
  id: string;
  role: "assistant";
  blocks: AIBlock[];
  contextUsed: ContextUsed;
  outcome: MessageOutcome;
  at: ISODateTime;
}
export interface UserMessage {
  id: string;
  role: "user";
  text: string;
  context: ContextRef[];
  at: ISODateTime;
}
export type ThreadMessage = UserMessage | AIMessage;

export interface ThreadSummary {
  id: ThreadId;
  title: string;
  pinned: boolean;
  updatedAt: ISODateTime;
}
export interface Thread extends ThreadSummary {
  messages: ThreadMessage[];
}

export interface UserTurn {
  text: string;
  context: ContextRef[];
}

export type AssistantStreamEvent =
  | { type: "status"; phase: "thinking" | "retrieving" | "composing" }
  | { type: "block_start"; block: AIBlock }
  | { type: "block_delta"; blockId: string; text: string }
  | { type: "block_end"; blockId: string }
  | { type: "context_used"; context: ContextUsed }
  | { type: "handoff"; target: "strategy_builder"; draft: StrategySpecDraft }
  | { type: "done"; outcome: MessageOutcome }
  | { type: "error"; code: string; message: string; retryable: boolean };
