/**
 * Simulated order pricing: principal, commission, transaction taxes, FX and settlement.
 * ASSUMPTION — fee schedule is illustrative; transaction-tax rates per D27.
 */
import { convert, fromMajor, money, multiplyByQuantity } from "@/lib/money/money";
import type { Asset, CurrencyCode, ISODate, Money, OrderSide, QuoteLine } from "@/types";
import { ccy } from "@/types/money";

const COMMISSION: Record<Asset["class"], number> = { equity: 0.001, etf: 0.001, bond: 0.0015, crypto: 0.005, private_company: 0.01, real_estate: 0.01 };
const FX_FEE = 0.0025;

/** Settlement cycles in business days (crypto same day; private placements settle at closing). */
export function settlement(a: Asset): { days: number | null; label: string } {
  if (a.class === "crypto") return { days: 0, label: "T+0" };
  if (a.class === "private_company" || a.class === "real_estate") return { days: null, label: "At closing, typically 20–30 business days" };
  if (a.country === "US") return { days: 1, label: "T+1" };
  return { days: 2, label: "T+2" };
}

export function addBusinessDays(from: Date, days: number): ISODate {
  const d = new Date(from);
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) left--;
  }
  return d.toISOString().slice(0, 10) as ISODate;
}

export function transactionTaxes(a: Asset, side: OrderSide, principal: Money): QuoteLine[] {
  const out: QuoteLine[] = [];
  if (side === "buy" && a.class === "equity" && a.country === "UK") {
    out.push({ label: "UK stamp duty reserve tax (0.5%)", amount: fromMajor((principal.minor / 100) * 0.005, principal.currency), kind: "tax", note: "Charged on purchases of UK shares." });
  }
  if (side === "buy" && a.class === "equity" && a.country === "FR") {
    out.push({ label: "French financial transaction tax (0.4%)", amount: fromMajor((principal.minor / 100) * 0.004, principal.currency), kind: "tax", note: "Applies to large French listed companies." });
  }
  return out;
}

export interface QuoteCalc {
  lines: QuoteLine[];
  /** Base-currency cash movement: negative for buys. */
  netCashBase: Money;
  settlementDate: ISODate;
  settlementLabel: string;
}

export function priceOrder(a: Asset, side: OrderSide, quantity: string, price: Money, fxToBase: number, base: CurrencyCode, now: Date): QuoteCalc {
  const principal = multiplyByQuantity(price, quantity);
  const commission = fromMajor(Math.max(1, (principal.minor / 100) * COMMISSION[a.class]), principal.currency);
  const lines: QuoteLine[] = [
    { label: side === "buy" ? "Principal" : "Proceeds", amount: principal, kind: "principal" },
    { label: a.class === "private_company" || a.class === "real_estate" ? "Placement fee (1.0%)" : `Commission (${(COMMISSION[a.class] * 100).toFixed(2)}%)`, amount: commission, kind: "fee" },
    ...transactionTaxes(a, side, principal),
  ];
  const localCosts = lines.filter((l) => l.kind !== "principal").reduce((s, l) => s + l.amount.minor, 0);
  const localNet = side === "buy" ? -(principal.minor + localCosts) : principal.minor - localCosts;
  let netBase = convert(money(localNet, principal.currency), base, fxToBase);
  if (principal.currency !== base) {
    const fxFee = fromMajor(Math.abs(netBase.minor / 100) * FX_FEE, base);
    lines.push({ label: `Currency conversion ${principal.currency}→${base} (0.25%)`, amount: fxFee, kind: "fx" });
    netBase = money(netBase.minor - fxFee.minor, base);
  }
  const s = settlement(a);
  return { lines, netCashBase: netBase, settlementDate: s.days === null ? addBusinessDays(now, 25) : addBusinessDays(now, s.days), settlementLabel: s.label };
}

export const USD = ccy("USD");
