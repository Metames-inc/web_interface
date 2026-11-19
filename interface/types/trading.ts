import type { AssetId } from "./asset";
import type { ComplianceCheck } from "./compliance";
import type { ISODate, ISODateTime, Money, Quantity } from "./money";

export type OrderSide = "buy" | "sell";
export type OrderType = "market" | "limit";
export type OrderStatus = "pending_settlement" | "settled" | "rejected" | "cancelled" | "subscription_pending";

export interface QuoteLine {
  label: string;
  amount: Money;
  kind: "principal" | "fee" | "tax" | "fx";
  note?: string;
}

export interface OrderRequest {
  assetId: AssetId;
  side: OrderSide;
  type: OrderType;
  quantity: Quantity;
  limitPrice?: Money;
}

export interface OrderQuote {
  request: OrderRequest;
  price: Money;
  lines: QuoteLine[];
  /** Cash moved, in the portfolio base currency (negative for buys). */
  netCashBase: Money;
  settlementDate: ISODate;
  settlementCycle: string;
  checks: ComplianceCheck[];
  allowed: boolean;
  kind: "order" | "subscription";
}

export interface Order {
  id: string;
  request: OrderRequest;
  quote: OrderQuote;
  status: OrderStatus;
  createdAt: ISODateTime;
  fillPrice?: Money;
  isSimulation: true;
}

export interface BankAccount {
  id: string;
  holderName: string;
  bankName: string;
  country: string;
  currency: string;
  /** Only the last characters are kept; the full number never leaves the form. */
  numberMasked: string;
  scheme: "iban" | "us_ach";
  regulator: string;
  status: "pending_verification" | "verified";
  addedAt: ISODateTime;
}

export interface PayoutBreakdown {
  gross: Money;
  lines: QuoteLine[];
  net: Money;
}

export interface Withdrawal {
  id: string;
  accountId: string;
  breakdown: PayoutBreakdown;
  status: "processing" | "paid";
  createdAt: ISODateTime;
  isSimulation: true;
}
