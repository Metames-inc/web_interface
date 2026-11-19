import { toMajor } from "@/lib/money/money";
import type { ISODateTime } from "@/types/money";
import type { StrategySpec, ValidationCheck, ValidationResult } from "@/types/strategy";

/**
 * Deterministic validation (brief 6.5). Pure: same spec + same clock → same result.
 * No AI involvement; every check has a plain-language explanation.
 */
export function validateSpec(spec: StrategySpec, now: ISODateTime, ctx: { referencePrice?: number } = {}): ValidationResult {
  const checks: ValidationCheck[] = [];
  const push = (id: string, label: string, ok: boolean | "warn", pass: string, fail: string) =>
    checks.push({ id, label, status: ok === "warn" ? "warn" : ok ? "pass" : "fail", explanation: ok === true ? pass : fail });

  push("asset", "Asset is specified", spec.assetId !== null, "The strategy refers to one specific asset.", "No asset is selected. Choose the exact asset this strategy applies to.");

  push("conditions", "At least one trigger condition", spec.conditions.length > 0, `${spec.conditions.length} condition(s) defined.`, "Add at least one price condition that starts the simulated action.");

  const positive = spec.conditions.every((c) => c.threshold.minor > 0);
  push("thresholds", "Thresholds are positive", spec.conditions.length === 0 ? false : positive, "All price thresholds are above zero.", "Every threshold must be a positive price.");

  const buys = spec.conditions.filter((c) => c.action === "simulate_buy").map((c) => toMajor(c.threshold));
  const sells = spec.conditions.filter((c) => c.action === "simulate_sell").map((c) => toMajor(c.threshold));
  const ordered = buys.length === 0 || sells.length === 0 || Math.max(...buys) < Math.min(...sells);
  push("order", "Exit is above entry", ordered, "Sell thresholds are above buy thresholds.", "A sell threshold is at or below a buy threshold, so the strategy could exit at a loss immediately.");

  push("size", "Position size is defined", spec.size !== null, "Size is defined.", "Define a quantity or a notional amount.");

  push("maxLoss", "Maximum loss is defined", spec.maxLoss !== null, "A maximum loss limit is set.", "Set a maximum loss, as a percentage or an amount, before authorizing.");

  const expiryOk = spec.expiresAt !== null && spec.expiresAt > now;
  push("expiry", "Expiry is in the future", expiryOk, "The strategy expires at a future date.", spec.expiresAt === null ? "Set an expiry date. Open-ended strategies are not allowed." : "The expiry date is in the past.");

  if (ctx.referencePrice !== undefined && buys.length > 0) {
    const nearest = Math.max(...buys);
    const far = nearest < ctx.referencePrice * 0.5;
    push("distance", "Entry is within a plausible range", far ? "warn" : true, "Entry threshold is within 50% of the current price.", "Entry threshold is more than 50% below the current price. Check for a typo.");
  }

  const ok = checks.every((c) => c.status !== "fail");
  return { ok, checks, at: now };
}
