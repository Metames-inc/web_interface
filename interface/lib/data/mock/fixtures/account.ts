/** Shared mutable account state for compliance, banking, listings and billing (mock only). */
import { fromMajor } from "@/lib/money/money";
import type { BankAccount, BillingState, KycProfile, Listing, Order, Plan, Withdrawal } from "@/types";
import { ccy, isoDate, isoDateTime } from "@/types/money";
import { daysAgo } from "../clock";

const USD = ccy("USD");

export const kyc: KycProfile = {
  level: "basic",
  steps: {
    basic: { tier: "basic", status: "approved", submittedAt: daysAgo(41), decidedAt: daysAgo(41), fields: { fullName: "Demo User", dateOfBirth: "1988-04-12", email: "demo@example.com", phone: "+971 ••• ••• 123", country: "AE" }, documents: [] },
    advanced: { tier: "advanced", status: "not_started", fields: {}, documents: [] },
    enhanced: { tier: "enhanced", status: "not_started", fields: {}, documents: [] },
  },
  investor: { usAccredited: "unknown", euClient: "retail", ukCategory: "not_set", aeProfessional: false, knowledgeTestPassed: false },
  tax: { residency: "AE", residencySource: "self_declared", usPerson: false, selfCertification: "none", wrappers: ["none"], incomeBand: "higher" },
};

export const orders: Order[] = [];
export const withdrawals: Withdrawal[] = [];

export const bankAccounts: BankAccount[] = [
  { id: "ba_1", holderName: "Demo User", bankName: "Sample National Bank PJSC", country: "AE", currency: "AED", numberMasked: "•••• 4312", scheme: "iban", regulator: "Central Bank of the UAE", status: "verified", addedAt: daysAgo(30) },
];

/** Banks the platform can pay out to (fictional names; real list depends on the payments partner). */
export const APPROVED_BANKS = [
  { name: "Sample National Bank PJSC", country: "AE", regulator: "Central Bank of the UAE" },
  { name: "Sample Gulf Bank PJSC", country: "AE", regulator: "Central Bank of the UAE" },
  { name: "Sample Bank plc", country: "GB", regulator: "PRA / FCA" },
  { name: "Sample Building Society", country: "GB", regulator: "PRA / FCA" },
  { name: "Sample Bank AG", country: "DE", regulator: "BaFin" },
  { name: "Sample Banque SA", country: "FR", regulator: "ACPR" },
  { name: "Sample Bank, N.A.", country: "US", regulator: "OCC / FDIC" },
  { name: "Sample Federal Credit Union", country: "US", regulator: "NCUA" },
];

export const pendingDistributions = { amount: fromMajor(1284.6, USD), items: [
  { label: "Halden Utilities quarterly dividend", amount: fromMajor(698.4, USD), payDate: isoDate("2026-11-20"), withheldAtSource: fromMajor(299.31, USD) },
  { label: "Meridian Telecom quarterly dividend", amount: fromMajor(586.2, USD), payDate: isoDate("2026-11-25"), withheldAtSource: fromMajor(251.23, USD) },
] };

export const listings: Listing[] = [
  {
    id: "ls_1",
    status: "changes_requested",
    title: "Al Quoz Light Industrial Units",
    assetClass: "real_estate",
    jurisdiction: "AE",
    description: "Six light-industrial units let to three tenants on 3-year leases.",
    legalStructure: "Freehold held personally; to be transferred to a DIFC SPV before offering",
    acquiredAt: isoDate("2019-09-12"),
    valuation: fromMajor(4_200_000, USD),
    targetRaise: fromMajor(1_500_000, USD),
    minTicket: fromMajor(25_000, USD),
    offeringRegime: "Private placement to professional clients (DFSA)",
    eligibleInvestors: ["Professional (AE)"],
    documents: [
      { id: "lsd_1", title: "Title deed", kind: "title_deed", issuedBy: "Dubai Land Department", issuedAt: isoDate("2019-09-12"), status: "verified", access: "kyc_advanced", required: true, jurisdiction: "AE" },
      { id: "lsd_2", title: "Independent valuation report", kind: "valuation", issuedBy: "Not provided", status: "missing", access: "kyc_enhanced", required: true },
      { id: "lsd_3", title: "SPV incorporation documents", kind: "incorporation", issuedBy: "Not provided", status: "missing", access: "kyc_advanced", required: true },
      { id: "lsd_4", title: "Tenancy contracts (Ejari)", kind: "lease_schedule", issuedBy: "Dubai Land Department", issuedAt: isoDate("2025-03-01"), status: "pending", access: "kyc_enhanced", required: true },
    ],
    reviewNotes: [
      { at: daysAgo(6), by: "system", note: "Submitted for review." },
      { at: daysAgo(4), by: "reviewer", note: "Please add an independent valuation (no older than 6 months) and the SPV incorporation documents. Assets held personally cannot be offered." },
    ],
    createdAt: daysAgo(9),
    updatedAt: daysAgo(4),
  },
];

export const PLANS: Plan[] = [
  { id: "free", name: "Starter", priceMonthly: fromMajor(0, USD), features: ["Assistant: 50 questions a month", "Sample portfolio", "Explore and compare"], limits: { assistantQueries: 50, seats: 1, listings: 0 } },
  { id: "pro", name: "Pro", priceMonthly: fromMajor(49, USD), features: ["Unlimited assistant questions", "Simulated strategies and orders", "Tax estimates in 5 jurisdictions", "1 private listing"], limits: { assistantQueries: null, seats: 1, listings: 1 } },
  { id: "family_office", name: "Family Office", priceMonthly: fromMajor(490, USD), features: ["Everything in Pro", "Up to 5 seats", "Up to 10 private listings", "Priority compliance review"], limits: { assistantQueries: null, seats: 5, listings: 10 } },
];

export const billing: BillingState = {
  plan: "pro",
  usage: { assistantQueries: 182, seats: 1, listings: 1 },
  billingCountry: "AE",
  paymentMethod: { brand: "Sample card", last4: "4242", expires: "09/28" },
  invoices: [
    { id: "INV-2026-011", period: "Nov 2026", issuedAt: isoDate("2026-11-01"), net: fromMajor(49, USD), vat: fromMajor(2.45, USD), vatRate: 0.05, total: fromMajor(51.45, USD), status: "paid" },
    { id: "INV-2026-010", period: "Oct 2026", issuedAt: isoDate("2026-10-01"), net: fromMajor(49, USD), vat: fromMajor(2.45, USD), vatRate: 0.05, total: fromMajor(51.45, USD), status: "paid" },
    { id: "INV-2026-009", period: "Sep 2026", issuedAt: isoDate("2026-09-01"), net: fromMajor(49, USD), vat: fromMajor(2.45, USD), vatRate: 0.05, total: fromMajor(51.45, USD), status: "paid" },
  ],
};

export const KYC_REVIEW_NOTE = isoDateTime("2026-11-13T21:00:00.000Z");
