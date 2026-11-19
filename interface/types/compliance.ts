import type { AssetClass, AssetId, Jurisdiction } from "./asset";
import type { ISODate, ISODateTime, Money } from "./money";

/** KYC in three tiers (owner request): basic → advanced → enhanced. */
export const KYC_TIERS = ["basic", "advanced", "enhanced"] as const;
export type KycTier = (typeof KYC_TIERS)[number];
export type KycLevel = "none" | KycTier;
export type KycStepStatus = "not_started" | "in_review" | "approved" | "rejected";

export interface KycStep {
  tier: KycTier;
  status: KycStepStatus;
  submittedAt?: ISODateTime;
  decidedAt?: ISODateTime;
  /** What the user supplied. Documents are referenced by file name only; nothing is uploaded in the MVP. */
  fields: Record<string, string>;
  documents: { kind: string; fileName: string }[];
  rejectionReason?: string;
}

/** Investor classification per jurisdiction. Thresholds live in lib/compliance (legal review pending). */
export interface InvestorStatus {
  usAccredited: "unknown" | "income" | "net_worth" | "professional_cert" | "not_accredited";
  euClient: "retail" | "sophisticated_retail" | "professional";
  ukCategory: "restricted" | "high_net_worth" | "sophisticated" | "not_set";
  aeProfessional: boolean;
  /** EU ECSP knowledge test passed (needed for non-sophisticated crowdfunding investors). */
  knowledgeTestPassed: boolean;
  netWorth?: Money;
  /** Date of the user's first high-risk investment request; drives the UK 24h cooling-off. */
  firstHighRiskRequestAt?: ISODateTime;
}

export interface TaxProfile {
  residency: Jurisdiction | null;
  /** Self-declared at Basic; fixed to the verified country once Advanced is approved (D34). */
  residencySource: "self_declared" | "verified";
  residencyVerifiedAt?: ISODateTime;
  tinMasked?: string;
  usPerson: boolean;
  /** FATCA/CRS self-certification (W-9 for US persons, W-8BEN / CRS form otherwise). */
  selfCertification: "none" | "w9" | "w8ben" | "crs";
  wrappers: ("uk_isa" | "fr_pea" | "none")[];
  incomeBand: "basic" | "higher" | "additional";
}

export interface KycProfile {
  level: KycLevel;
  steps: Record<KycTier, KycStep>;
  investor: InvestorStatus;
  tax: TaxProfile;
}

export type CheckSeverity = "pass" | "warn" | "block";
export interface ComplianceCheck {
  id: string;
  label: string;
  severity: CheckSeverity;
  explanation: string;
  /** Short rule reference, e.g. "SEC Reg D 506(c)". ASSUMPTION — needs legal review. */
  rule?: string;
  /** Where the user can resolve a block. */
  fixHref?: string;
}

export type InvestAction = "view_documents" | "buy" | "sell" | "subscribe" | "list_asset" | "withdraw";

export interface EligibilityRequest {
  action: InvestAction;
  assetId?: AssetId;
  assetClass?: AssetClass;
  assetCountry?: Jurisdiction;
  isPrivatePlacement?: boolean;
  /** For subscriptions and orders, in USD. */
  amountUsd?: number;
}

export interface EligibilityResult {
  allowed: boolean;
  checks: ComplianceCheck[];
  requiredTier: KycLevel;
}

export type { ISODate };
