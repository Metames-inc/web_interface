import { ACTION_PROMPTS, SCRIPTED_PROMPTS } from "@/lib/copy/prompts";
import type { ContextRef } from "@/types";

/** Suggested prompts depend on what is attached or in view (brief 6.1), not a generic list. */
export function suggestedPrompts(ctx: ContextRef[]): { label: string; text: string }[] {
  const asset = ctx.find((c) => c.kind === "asset");
  const assets = ctx.filter((c) => c.kind === "asset" || c.kind === "comparison");
  const portfolio = ctx.find((c) => c.kind === "portfolio");
  if (asset && assets.length === 1) {
    return [
      { label: `Buy 10 of ${asset.label}`, text: `Buy 10 shares of ${asset.label}.` },
      { label: `Can I invest in ${asset.label}?`, text: `Can I invest in ${asset.label}?` },
      { label: `Tax if I sell ${asset.label}`, text: `What tax would I pay if I sell ${asset.label}?` },
      { label: `Draft a simulated entry for ${asset.label}`, text: SCRIPTED_PROMPTS.strategy },
      { label: "Compare with similar assets", text: SCRIPTED_PROMPTS.compare },
      { label: "Screen for income alternatives", text: SCRIPTED_PROMPTS.screen },
    ];
  }
  if (assets.length >= 2) return [{ label: "Compare the attached assets", text: SCRIPTED_PROMPTS.compare }, { label: "Biggest risks in my portfolio", text: SCRIPTED_PROMPTS.risks }];
  if (portfolio) {
    return [
      { label: "What are the biggest risks?", text: SCRIPTED_PROMPTS.risks },
      { label: "Why did it underperform last month?", text: SCRIPTED_PROMPTS.underperformance },
      { label: "Opportunities with $100,000 at moderate risk", text: SCRIPTED_PROMPTS.opportunities },
    ];
  }
  return Object.values(SCRIPTED_PROMPTS).map((text) => ({ label: text, text }));
}

export function actionPrompts(): { label: string; text: string }[] {
  return Object.values(ACTION_PROMPTS).map((text) => ({ label: text, text }));
}
