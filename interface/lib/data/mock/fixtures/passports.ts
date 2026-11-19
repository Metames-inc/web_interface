/**
 * Asset passports (owner request): ownership, dates, structure, eligibility and documents.
 * All entities and documents are fictional. Document access is gated by KYC tier.
 */
import { fromMajor } from "@/lib/money/money";
import type { Asset, AssetDocument, AssetPassport, Jurisdiction } from "@/types";
import { isoDate, isoDateTime } from "@/types/money";
import { assets } from "./assets";

const d = isoDate;
let n = 0;
const doc = (title: string, kind: string, issuedBy: string, issuedAt: string, access: AssetDocument["access"], extra: Partial<AssetDocument> = {}): AssetDocument => ({
  id: `doc_${++n}`, title, kind, issuedBy, issuedAt: d(issuedAt), status: "verified", access, required: true, ...extra,
});

const ALL_SUPPORTED: Jurisdiction[] = ["US", "UK", "DE", "FR", "AE"];

const LISTED_IPO: Record<string, string> = {
  eq_nvli: "1998-05-12", eq_hldu: "1987-03-02", eq_crvp: "2004-10-19", eq_mrtg: "1995-07-24", eq_asts: "2012-09-14",
  eq_qsrp: "2008-02-27", eq_lmbc: "1979-11-05", eq_bwbk: "1997-06-30", eq_orxl: "2016-04-11", eq_kstl: "2019-11-20",
};

function listed(a: Asset): AssetPassport {
  const isFund = a.class === "etf";
  const isBond = a.class === "bond";
  const isCrypto = a.class === "crypto";
  const listedAt = LISTED_IPO[a.id] ?? (isBond ? "2024-03-01" : isCrypto ? "2020-07-01" : "2014-06-02");
  const documents: AssetDocument[] = isCrypto
    ? [doc("Protocol white paper", "white_paper", "Sample Foundation", "2020-06-15", "public"), doc("Market abuse and risk disclosure", "risk_disclosure", "AssetsAI", "2026-01-10", "public")]
    : isBond
      ? [doc("Offering circular", "prospectus", a.name.split(" ").slice(0, 2).join(" "), listedAt, "public"), doc("Rating report", "rating", "Sample Ratings", "2026-07-16", "kyc_advanced")]
      : isFund
        ? [
            doc("Fund prospectus", "prospectus", "Sample Fund Trust", "2026-03-01", "public"),
            a.country === "US"
              ? doc("EU Key Information Document (PRIIPs)", "kid", "Sample Fund Trust", "2026-03-01", "public", { status: "missing", required: false })
              : doc("Key Information Document (PRIIPs)", "kid", "Sample Fund Manager", "2026-02-01", "public"),
            doc("Annual report and accounts", "annual_report", "Sample Fund Trust", "2026-04-30", "public"),
          ]
        : [
            doc("Annual report (audited)", "annual_report", a.name, "2026-03-20", "public"),
            doc("Interim report", "interim_report", a.name, "2026-08-14", "public"),
            doc("Articles of association", "constitution", a.name, "2019-05-02", "public"),
          ];
  return {
    assetId: a.id,
    owner: { display: isFund ? "Fund shareholders" : isBond ? "Bondholders (issuer: " + (a.class === "bond" ? a.bond.issuer : "") + ")" : isCrypto ? "Distributed holders" : "Public shareholders", type: isBond ? "issuer" : "public_shareholders" },
    legalStructure: isFund ? (a.country === "US" ? "US-domiciled ETF (open-ended investment company)" : "UCITS-style ETF") : isBond ? "Registered debt security" : isCrypto ? "Native protocol token (not a security under this platform's classification)" : `Listed company (${a.country === "US" ? "Delaware corporation" : a.country === "UK" ? "public limited company" : a.country === "AE" ? "PJSC" : "joint stock company"})`,
    listedAt: d(listedAt),
    listingVenue: a.market ?? "Over the counter",
    listingType: isBond ? "otc" : "exchange",
    encumbrances: [],
    exitRoute: isCrypto ? "Sell on a venue 24/7" : "Sell on exchange during market hours",
    eligibility: { kycTier: "advanced", investorTypes: ["Retail", "Professional"], jurisdictions: ALL_SUPPORTED.filter((j) => !a.restrictedIn?.includes(j)) },
    history: [{ at: d(listedAt), event: "ipo", description: isBond ? "Issued and admitted to trading." : isCrypto ? "Network launched." : "Admitted to trading." }],
    documents,
    verifiedAt: isoDateTime("2026-10-02T09:00:00.000Z"),
  };
}

const CUSTOM: Record<string, Omit<AssetPassport, "assetId">> = {
  re_mlp: {
    owner: { display: "Marina Logistics SPV Ltd (DIFC)", type: "spv" },
    legalStructure: "Freehold, held by a DIFC special purpose vehicle; investors hold SPV shares",
    acquiredAt: d("2021-04-18"), listedAt: d("2025-09-01"), listingVenue: "AssetsAI private placements", listingType: "platform_private",
    encumbrances: ["First-ranking mortgage, 45% loan-to-value, matures 2030"],
    minInvestment: fromMajor(25_000, "USD" as never), lockupMonths: 36, exitRoute: "Secondary transfer window each quarter, or sale of the asset after year 5",
    eligibility: { kycTier: "enhanced", investorTypes: ["Professional client (DFSA)", "Accredited investor (US)", "Sophisticated / HNW (UK)", "Professional or ECSP-tested (EU)"], jurisdictions: ALL_SUPPORTED },
    history: [
      { at: d("2019-06-01"), event: "acquired", description: "Land plot acquired by the developer." },
      { at: d("2021-04-18"), event: "acquired", description: "Completed building acquired by the SPV for AED 318M." },
      { at: d("2024-02-10"), event: "refinanced", description: "Refinanced at 45% LTV." },
      { at: d("2025-09-01"), event: "listed", description: "SPV shares offered privately on AssetsAI." },
      { at: d("2026-09-30"), event: "valuation", description: "Independent valuation: AED 412M." },
    ],
    documents: [
      doc("Title deed", "title_deed", "Dubai Land Department", "2021-04-18", "kyc_advanced", { jurisdiction: "AE" }),
      doc("SPV certificate of incorporation", "incorporation", "DIFC Registrar of Companies", "2021-03-02", "kyc_advanced", { jurisdiction: "AE" }),
      doc("Independent valuation report (RICS)", "valuation", "Sample Valuers LLP", "2026-09-30", "kyc_enhanced"),
      doc("Tenancy schedule and leases", "lease_schedule", "Marina Logistics SPV Ltd", "2026-10-01", "kyc_enhanced"),
      doc("Building completion certificate", "permit", "Dubai Municipality", "2020-12-14", "kyc_advanced", { jurisdiction: "AE" }),
      doc("Mortgage agreement", "financing", "Sample Bank PJSC", "2024-02-10", "nda"),
      doc("Private placement memorandum", "ppm", "Marina Logistics SPV Ltd", "2025-08-20", "kyc_enhanced"),
      doc("Property insurance policy", "insurance", "Sample Insurance PJSC", "2026-01-01", "kyc_enhanced", { expiresAt: d("2026-12-31") }),
    ],
    verifiedAt: isoDateTime("2026-10-05T09:00:00.000Z"),
  },
  re_cqo: {
    owner: { display: "Canary Quay Property LP", type: "fund" },
    legalStructure: "Leasehold (999 years) held by an English limited partnership",
    acquiredAt: d("2017-11-03"), listedAt: d("2024-05-15"), listingVenue: "AssetsAI private placements", listingType: "platform_private",
    encumbrances: ["Senior debt facility, 52% loan-to-value"],
    minInvestment: fromMajor(50_000, "USD" as never), lockupMonths: 24, exitRoute: "Annual liquidity window; sale targeted for 2029",
    eligibility: { kycTier: "enhanced", investorTypes: ["Sophisticated / HNW (UK)", "Accredited investor (US)", "Professional (EU, AE)"], jurisdictions: ["UK", "US", "DE", "FR", "AE"] },
    history: [
      { at: d("2017-11-03"), event: "acquired", description: "Acquired by the LP for GBP 171M." },
      { at: d("2024-05-15"), event: "listed", description: "LP interests offered privately." },
      { at: d("2026-09-30"), event: "valuation", description: "Valuation: GBP 186M; occupancy 81%." },
    ],
    documents: [
      doc("Title register (HM Land Registry)", "title_deed", "HM Land Registry", "2026-10-01", "kyc_advanced", { jurisdiction: "UK" }),
      doc("Energy performance certificate", "epc", "Sample Assessors Ltd", "2023-04-11", "public", { jurisdiction: "UK", expiresAt: d("2033-04-10") }),
      doc("Valuation report (RICS Red Book)", "valuation", "Sample Valuers LLP", "2026-09-30", "kyc_enhanced"),
      doc("Limited partnership agreement", "lpa", "Canary Quay Property LP", "2017-10-20", "kyc_enhanced"),
      doc("Information memorandum", "im", "Canary Quay Property LP", "2024-05-01", "kyc_enhanced"),
      doc("Fire risk assessment", "safety", "Sample Fire Safety Ltd", "2025-02-01", "kyc_advanced", { status: "expired", expiresAt: d("2026-02-01") }),
    ],
    verifiedAt: isoDateTime("2026-10-05T09:00:00.000Z"),
  },
  re_amf: {
    owner: { display: "Austin Multifamily Fund I LLC", type: "fund" },
    legalStructure: "Delaware LLC owning four Texas properties in fee simple",
    acquiredAt: d("2022-08-30"), listedAt: d("2025-01-20"), listingVenue: "AssetsAI private placements", listingType: "platform_private",
    encumbrances: ["Agency loans on each property, blended 55% LTV"],
    minInvestment: fromMajor(25_000, "USD" as never), lockupMonths: 60, exitRoute: "Portfolio sale targeted in year 6",
    eligibility: { kycTier: "enhanced", investorTypes: ["Accredited investor (Reg D 506(c))"], jurisdictions: ["US"] },
    history: [
      { at: d("2022-08-30"), event: "acquired", description: "Four properties acquired for USD 221M." },
      { at: d("2025-01-20"), event: "listed", description: "LLC units offered under Reg D 506(c)." },
    ],
    documents: [
      doc("Warranty deeds (4)", "title_deed", "Travis County Clerk", "2022-08-30", "kyc_advanced", { jurisdiction: "US" }),
      doc("Owner's title insurance policies", "title_insurance", "Sample Title Co.", "2022-08-30", "kyc_enhanced", { jurisdiction: "US" }),
      doc("Operating agreement", "operating_agreement", "Austin Multifamily Fund I LLC", "2022-07-15", "kyc_enhanced"),
      doc("Form D filing", "regulatory_filing", "SEC EDGAR (sample)", "2025-01-28", "public", { jurisdiction: "US" }),
      doc("Property tax statements 2025", "tax", "Travis County Tax Office", "2025-10-01", "kyc_enhanced"),
    ],
    verifiedAt: isoDateTime("2026-10-05T09:00:00.000Z"),
  },
};

function privateCo(a: Asset): AssetPassport {
  const p = a.class === "private_company" ? a.privateCo : null;
  const country = a.country;
  return {
    assetId: a.id,
    owner: { display: `Founders and ${p?.investors.length ?? 0} institutional investors`, type: "company" },
    legalStructure: country === "UK" ? "Private limited company (England and Wales)" : country === "AE" ? "ADGM private company limited by shares" : "Delaware C-corporation",
    acquiredAt: undefined as never,
    listedAt: d("2026-06-01"),
    listingVenue: "AssetsAI private placements",
    listingType: "platform_private",
    encumbrances: [],
    minInvestment: fromMajor(10_000, "USD" as never),
    lockupMonths: 48,
    exitRoute: "Trade sale or IPO; no scheduled liquidity",
    eligibility: { kycTier: "enhanced", investorTypes: ["Accredited (US)", "Sophisticated / HNW (UK)", "Professional or ECSP-tested (EU)", "Professional (AE)"], jurisdictions: ALL_SUPPORTED },
    history: [
      ...(p ? [{ at: p.lastRoundDate, event: "funding_round" as const, description: `${p.lastRound} led by ${p.investors[0]}.` }] : []),
      { at: d("2026-06-01"), event: "listed", description: "Secondary shares offered privately." },
    ],
    documents: [
      doc("Certificate of incorporation", "incorporation", country === "UK" ? "Companies House" : country === "AE" ? "ADGM Registration Authority" : "Delaware Division of Corporations", "2019-02-11", "kyc_advanced", { jurisdiction: country }),
      doc("Capitalisation table", "cap_table", a.name, "2026-09-30", "kyc_enhanced"),
      doc("Shareholders' agreement", "sha", a.name, p?.lastRoundDate ?? "2026-01-01", "nda"),
      doc("Audited financial statements 2025", "financials", "Sample Audit LLP", "2026-04-15", "kyc_enhanced"),
      doc("Information memorandum", "im", a.name, "2026-05-20", "kyc_enhanced"),
      doc("Subscription agreement (template)", "subscription", a.name, "2026-05-20", "kyc_enhanced"),
    ],
    verifiedAt: isoDateTime("2026-09-02T09:00:00.000Z"),
  };
}

export const passports = new Map<string, AssetPassport>();
for (const a of assets) {
  const custom = CUSTOM[a.id];
  passports.set(a.id, custom ? { assetId: a.id, ...custom } : a.class === "private_company" ? privateCo(a) : listed(a));
}
for (const p of passports.values()) if (p.acquiredAt === undefined) delete (p as Partial<AssetPassport>).acquiredAt;
