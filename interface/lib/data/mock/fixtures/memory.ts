import type { MemoryConsent, MemoryItem, MemoryItemId } from "@/types/memory";
import { daysAgo } from "../clock";

const mid = (s: string) => s as MemoryItemId;
type Seed = Omit<MemoryItem, "id" | "createdAt" | "updatedAt" | "enabled"> & { age: number; enabled?: boolean; used?: number };

const seeds: Seed[] = [
  { category: "goals_profile", origin: "stated", content: "Primary goal: preserve capital in real terms with moderate growth over 5–7 years.", useCount: 14, age: 40 },
  { category: "goals_profile", origin: "stated", content: "Investing on behalf of a single-family office; reports quarterly to family members.", useCount: 6, age: 40 },
  { category: "goals_profile", origin: "stated", content: "Base currency is USD; liabilities partly in AED.", useCount: 9, age: 40 },
  { category: "risk_preferences", origin: "stated", content: "Risk tolerance: moderate. Comfortable with a 12% peak-to-trough drawdown.", useCount: 18, age: 40 },
  { category: "risk_preferences", origin: "stated", content: "No single position above 10% of the portfolio.", useCount: 11, age: 38 },
  { category: "risk_preferences", origin: "derived", derivedFrom: "Declined 3 high-volatility suggestions in October", content: "Tends to avoid assets with 30-day volatility above 40%.", useCount: 4, age: 12 },
  { category: "holdings_context", origin: "stated", content: "Northvale Industrial holding is a long-term core position; not for sale before 2027.", useCount: 5, age: 33 },
  { category: "holdings_context", origin: "derived", derivedFrom: "Portfolio ledger", content: "Fixed income is concentrated in USD-denominated paper.", useCount: 3, age: 9 },
  { category: "holdings_context", origin: "stated", content: "MENA allocation is intentionally held in a separate account.", useCount: 2, age: 25 },
  { category: "decisions_rationale", origin: "stated", content: "Added Halden Utilities for income stability after the September rate decision.", useCount: 3, age: 28 },
  { category: "decisions_rationale", origin: "derived", derivedFrom: "Strategy 'HLDU income top-up' completed", content: "Prefers staged entries over single large purchases.", useCount: 2, age: 12 },
  { category: "decisions_rationale", origin: "stated", content: "Reduced crypto exposure in Q3 due to custody concerns.", useCount: 1, age: 60 },
  { category: "interests", origin: "stated", content: "Interested in GCC logistics and infrastructure.", useCount: 7, age: 40 },
  { category: "interests", origin: "derived", derivedFrom: "Viewed 6 dividend ETFs in the last 30 days", content: "Researching dividend-focused ETFs.", useCount: 4, age: 6 },
  { category: "interests", origin: "derived", derivedFrom: "Asset page views", content: "Follows warehouse automation private companies.", useCount: 1, age: 15 },
  { category: "interests", origin: "stated", content: "Prefers sukuk over conventional bonds for the MENA allocation where yields are comparable.", useCount: 3, age: 22 },
  { category: "behavioural_patterns", origin: "derived", derivedFrom: "Session activity", content: "Usually reviews the portfolio on Monday mornings (UTC+4).", useCount: 0, age: 7, enabled: false },
  { category: "behavioural_patterns", origin: "derived", derivedFrom: "Compare usage", content: "Typically compares 3 assets at a time.", useCount: 2, age: 10 },
  { category: "behavioural_patterns", origin: "derived", derivedFrom: "Assistant threads", content: "Asks for methodology before acting on a risk flag.", useCount: 5, age: 18 },
  { category: "behavioural_patterns", origin: "derived", derivedFrom: "Strategy edits", content: "Usually tightens max-loss limits suggested by the assistant.", useCount: 2, age: 14 },
];

export const memoryItems: MemoryItem[] = seeds.map(({ age, enabled, used: _u, ...s }, i) => ({
  ...s,
  id: mid(`mem_${String(i + 1).padStart(2, "0")}`),
  createdAt: daysAgo(age),
  updatedAt: daysAgo(Math.max(0, age - 2)),
  ...(s.useCount > 0 ? { lastUsedAt: daysAgo(Math.min(age, 3)) } : {}),
  enabled: enabled ?? true,
}));

export const memoryConsent: MemoryConsent = {
  memoryEnabled: true,
  deriveFromActivity: true,
  usePortfolioData: true,
};
