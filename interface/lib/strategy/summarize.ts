import { formatDate, formatMoney, formatPct, formatQuantity } from "@/lib/format";
import type { StrategySpec } from "@/types";

/** Plain-language description of exactly what an authorized simulation will do (brief 6.5). */
export function summarizeSpec(spec: StrategySpec, assetName: string | null): string[] {
  const lines: string[] = [];
  const asset = assetName ?? "the selected asset";
  const size =
    spec.size?.kind === "quantity" ? `${formatQuantity(spec.size.quantity.value)} units` : spec.size ? formatMoney(spec.size.notional) : "an unspecified size";
  for (const c of spec.conditions) {
    const verb = c.action === "simulate_buy" ? "record a simulated purchase" : "record a simulated sale";
    lines.push(`When the price of ${asset} is ${c.comparator === "lte" ? "at or below" : "at or above"} ${formatMoney(c.threshold)}, AssetsAI will ${verb} of ${size}.`);
  }
  if (spec.maxLoss) lines.push(`Monitoring stops if the simulated loss exceeds ${spec.maxLoss.kind === "pct" ? formatPct(spec.maxLoss.value, { digits: 1 }) : formatMoney(spec.maxLoss.value)}.`);
  if (spec.limits.maxOrders) lines.push(`At most ${spec.limits.maxOrders} simulated order${spec.limits.maxOrders > 1 ? "s" : ""} will be recorded.`);
  if (spec.expiresAt) lines.push(`The strategy expires on ${formatDate(spec.expiresAt, { style: "datetime", timeZone: "UTC" })}.`);
  lines.push(`Notifications: ${[spec.notifications.onTrigger && "when triggered", spec.notifications.onExpiry && "at expiry"].filter(Boolean).join(" and ") || "none"}, in the app.`);
  lines.push("No real order is sent to any broker or exchange. You can pause or cancel at any time.");
  return lines;
}
