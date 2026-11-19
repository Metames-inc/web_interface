import type { StrategyStatus } from "@/types/strategy";

/**
 * Strategy lifecycle (brief 6.5). The only way a status may change.
 * The AI can draft; only the user can authorize; execution is always simulated.
 */
export const TRANSITIONS: Record<StrategyStatus, readonly StrategyStatus[]> = {
  draft: ["validated", "cancelled"],
  validated: ["draft", "authorized", "cancelled"],
  authorized: ["active", "draft", "cancelled", "expired"],
  active: ["paused", "triggered", "cancelled", "expired"],
  paused: ["active", "cancelled", "expired"],
  triggered: ["active", "completed", "cancelled"],
  completed: [],
  cancelled: [],
  expired: [],
};

export function canTransition(from: StrategyStatus, to: StrategyStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: StrategyStatus, to: StrategyStatus): void {
  if (!canTransition(from, to)) throw new Error(`Illegal strategy transition: ${from} → ${to}`);
}

export const isTerminal = (s: StrategyStatus) => TRANSITIONS[s].length === 0;
export const canPause = (s: StrategyStatus) => canTransition(s, "paused");
export const canCancel = (s: StrategyStatus) => canTransition(s, "cancelled");
export const isEditable = (s: StrategyStatus) => s === "draft" || s === "validated";

/** Linear stages shown in the StatusTimeline. Terminal alternatives replace the last stage. */
export const TIMELINE_STAGES: readonly StrategyStatus[] = [
  "draft",
  "validated",
  "authorized",
  "active",
  "triggered",
  "completed",
];
