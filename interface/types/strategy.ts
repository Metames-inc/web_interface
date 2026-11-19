import type { AssetId } from "./asset";
import type { ISODateTime, Money, Quantity, Ratio } from "./money";

export type StrategyId = string & { readonly __strategy: true };

/** Brief 6.5 lifecycle. `paused` is a sub-state of active, shown in the timeline. */
export const STRATEGY_STATUSES = [
  "draft",
  "validated",
  "authorized",
  "active",
  "paused",
  "triggered",
  "completed",
  "cancelled",
  "expired",
] as const;
export type StrategyStatus = (typeof STRATEGY_STATUSES)[number];
export const TERMINAL_STATUSES: readonly StrategyStatus[] = ["completed", "cancelled", "expired"];

export type Comparator = "gte" | "lte";
export interface TriggerCondition {
  id: string;
  kind: "price";
  assetId: AssetId;
  comparator: Comparator;
  threshold: Money;
  action: "simulate_buy" | "simulate_sell";
}

export interface StrategySpec {
  title: string;
  assetId: AssetId | null; // null = unresolved (ambiguity flag)
  conditions: TriggerCondition[];
  size: { kind: "quantity"; quantity: Quantity } | { kind: "notional"; notional: Money } | null;
  limits: { maxPositionValue?: Money; maxOrders?: number };
  maxLoss: { kind: "pct"; value: Ratio } | { kind: "amount"; value: Money } | null;
  expiresAt: ISODateTime | null;
  notifications: { onTrigger: boolean; onExpiry: boolean; channel: "in_app" | "email_placeholder" };
}

export interface AmbiguityFlag {
  field: keyof StrategySpec | string;
  phrase: string;
  message: string;
}

export interface StrategySpecDraft {
  sourceText: string;
  spec: StrategySpec;
  ambiguities: AmbiguityFlag[];
}

export type ValidationStatus = "pass" | "warn" | "fail";
export interface ValidationCheck {
  id: string;
  label: string;
  status: ValidationStatus;
  explanation: string;
}
export interface ValidationResult {
  ok: boolean;
  checks: ValidationCheck[];
  at: ISODateTime;
}

export interface AuthorizationProof {
  method: "typed";
  typed: string;
  at: ISODateTime;
}

export interface Strategy {
  id: StrategyId;
  status: StrategyStatus;
  spec: StrategySpec;
  sourceText: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  lastCheckedAt?: ISODateTime;
  validation?: ValidationResult;
  authorization?: AuthorizationProof;
  /** Open questions from the intent parser; cleared as the user resolves them. */
  ambiguities?: AmbiguityFlag[];
  /** Simulated fills recorded when conditions trigger. Never real orders. */
  fills?: { conditionId: string; at: ISODateTime; price: Money; quantity: Quantity; action: TriggerCondition["action"] }[];
  isSimulation: true;
}

export interface StrategySummary {
  id: StrategyId;
  title: string;
  status: StrategyStatus;
  assetId: AssetId | null;
  updatedAt: ISODateTime;
  isSimulation: true;
}

export type Actor = "user" | "ai" | "system";
export interface StrategyEvent {
  id: string;
  strategyId: StrategyId;
  from: StrategyStatus | null;
  to: StrategyStatus;
  actor: Actor;
  at: ISODateTime;
  note: string;
}
