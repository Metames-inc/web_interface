import type { AssetClass, AssetId, Jurisdiction } from "./asset";
import type { KycLevel } from "./compliance";
import type { ISODate, ISODateTime, Money } from "./money";

export type DocumentAccess = "public" | "kyc_advanced" | "kyc_enhanced" | "nda";
export type DocumentStatus = "verified" | "pending" | "expired" | "missing";

export interface AssetDocument {
  id: string;
  title: string;
  kind: string;
  jurisdiction?: Jurisdiction;
  issuedBy: string;
  issuedAt?: ISODate;
  expiresAt?: ISODate;
  status: DocumentStatus;
  access: DocumentAccess;
  pages?: number;
  required: boolean;
}

export interface OwnershipEvent {
  at: ISODate;
  event: "acquired" | "listed" | "transfer" | "refinanced" | "valuation" | "funding_round" | "ipo";
  description: string;
}

/** The "asset card": who owns it, since when, how it is held and who may invest (owner request). */
export interface AssetPassport {
  assetId: AssetId;
  owner: { display: string; type: "public_shareholders" | "fund" | "spv" | "company" | "individual_masked" | "issuer" };
  legalStructure: string;
  acquiredAt?: ISODate;
  listedAt: ISODate;
  listingVenue: string;
  listingType: "exchange" | "platform_private" | "user_listed" | "otc";
  encumbrances: string[];
  minInvestment?: Money;
  lockupMonths?: number;
  exitRoute: string;
  eligibility: { kycTier: KycLevel; investorTypes: string[]; jurisdictions: Jurisdiction[] };
  history: OwnershipEvent[];
  documents: AssetDocument[];
  verifiedAt?: ISODateTime;
}

export type ListingStatus = "draft" | "submitted" | "in_review" | "changes_requested" | "approved" | "live" | "withdrawn";

export interface Listing {
  id: string;
  status: ListingStatus;
  title: string;
  assetClass: Extract<AssetClass, "real_estate" | "private_company">;
  jurisdiction: Jurisdiction;
  description: string;
  legalStructure: string;
  acquiredAt?: ISODate;
  valuation?: Money;
  targetRaise?: Money;
  minTicket?: Money;
  offeringRegime: string;
  eligibleInvestors: string[];
  documents: AssetDocument[];
  reviewNotes: { at: ISODateTime; by: "reviewer" | "system"; note: string }[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  /** Set when approved and published to Explore (private, eligibility-gated). */
  assetId?: AssetId;
}

export interface Plan {
  id: "free" | "pro" | "family_office";
  name: string;
  priceMonthly: Money;
  features: string[];
  limits: { assistantQueries: number | null; seats: number; listings: number };
}
export interface Invoice {
  id: string;
  period: string;
  issuedAt: ISODate;
  net: Money;
  vat: Money;
  vatRate: number;
  total: Money;
  status: "paid" | "due";
}
export interface BillingState {
  plan: Plan["id"];
  usage: { assistantQueries: number; seats: number; listings: number };
  vatId?: string;
  billingCountry: Jurisdiction;
  paymentMethod: { brand: string; last4: string; expires: string } | null;
  invoices: Invoice[];
}
