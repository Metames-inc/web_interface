import type { Jurisdiction } from "./asset";
import type { CurrencyCode } from "./money";

export type UserId = string & { readonly __user: true };

export interface User {
  id: UserId;
  displayName: string;
  initials: string;
  residency: Jurisdiction | null;
}

export type Theme = "dark" | "light";
export type Density = "comfortable" | "compact";
export type SupportedLocale = "en-US" | "en-GB";

export interface Preferences {
  theme: Theme;
  density: Density;
  baseCurrency: CurrencyCode;
  locale: SupportedLocale;
  notifications: { strategyTriggers: boolean; staleData: boolean; weeklySummary: boolean };
}

export interface OnboardingState {
  completed: boolean;
  skippedSteps: string[];
  goals: string[];
  horizon: "lt_1y" | "1_3y" | "3_7y" | "gt_7y" | null;
  riskTolerance: "conservative" | "moderate" | "growth" | null;
  residency: Jurisdiction | null;
  useSamplePortfolio: boolean;
}
