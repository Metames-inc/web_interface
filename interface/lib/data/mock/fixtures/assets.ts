/**
 * 30 fictional instruments across all six classes (Q3 default: no real tickers).
 * Every name, identifier and number here is invented for the MVP.
 */
import { fromMajor } from "@/lib/money/money";
import type {
  Asset,
  AssetId,
  BondAsset,
  CryptoAsset,
  EquityAsset,
  EtfAsset,
  Jurisdiction,
  PrivateCompanyAsset,
  RealEstateAsset,
  Region,
} from "@/types/asset";
import { ccy, isoDate, ratio, type CurrencyCode, type ISODateTime } from "@/types/money";
import type { SourceId, Sourced } from "@/types/source";
import { MOCK_NOW_ISO, daysAgo } from "../clock";
import { SRC } from "./sources";

export const USD = ccy("USD");
export const GBP = ccy("GBP");
export const AED = ccy("AED");
export const SAR = ccy("SAR");
export const EUR = ccy("EUR");

const aid = (s: string) => s as AssetId;
const at = <T,>(value: T, sourceId: SourceId = SRC.market, asOf: ISODateTime = MOCK_NOW_ISO): Sourced<T> => ({
  value,
  sourceId,
  asOf,
});
const m = (major: number, c: CurrencyCode) => fromMajor(major, c);
const r = ratio;

interface Common {
  id: string;
  name: string;
  ticker: string;
  market?: string;
  region: Region;
  country: Jurisdiction;
  currency: CurrencyCode;
  description: string;
  restrictedIn?: Jurisdiction[];
}

function base(c: Common, sourceIds: SourceId[], asOf: ISODateTime = MOCK_NOW_ISO) {
  return {
    id: aid(c.id),
    name: c.name,
    identifier: { kind: "ticker" as const, value: c.ticker },
    ...(c.market ? { market: c.market } : {}),
    region: c.region,
    country: c.country,
    currency: c.currency,
    asOf,
    sourceIds,
    isSample: true as const,
    description: c.description,
    ...(c.restrictedIn ? { restrictedIn: c.restrictedIn } : {}),
  };
}

function equity(
  c: Common,
  e: { price: number; chg: number; mcapB: number; pe?: number; dy?: number; vol: number; sector: string; revB?: number; margin?: number },
): EquityAsset {
  return {
    ...base(c, [SRC.market, SRC.filings, SRC.news]),
    class: "equity",
    equity: {
      price: at(m(e.price, c.currency)),
      change1d: at(r(e.chg)),
      marketCap: at(m(e.mcapB * 1e9, c.currency)),
      ...(e.pe !== undefined ? { peRatio: at(e.pe) } : {}),
      ...(e.dy !== undefined ? { dividendYield: at(r(e.dy), SRC.filings, daysAgo(30)) } : {}),
      volatility30d: at(r(e.vol)),
      sector: e.sector,
      ...(e.revB !== undefined ? { revenueTtm: at(m(e.revB * 1e9, c.currency), SRC.filings, daysAgo(45)) } : {}),
      ...(e.margin !== undefined ? { netMargin: at(r(e.margin), SRC.filings, daysAgo(45)) } : {}),
    },
  };
}

function etf(
  c: Common,
  e: { nav: number; chg: number; er: number; aumB: number; dy?: number; vol: number; holdings: number; focus: string },
): EtfAsset {
  return {
    ...base(c, [SRC.market, SRC.filings]),
    class: "etf",
    etf: {
      nav: at(m(e.nav, c.currency)),
      change1d: at(r(e.chg)),
      expenseRatio: at(r(e.er), SRC.filings, daysAgo(60)),
      aum: at(m(e.aumB * 1e9, c.currency)),
      ...(e.dy !== undefined ? { distributionYield: at(r(e.dy), SRC.filings, daysAgo(30)) } : {}),
      volatility30d: at(r(e.vol)),
      holdingsCount: e.holdings,
      focus: e.focus,
    },
  };
}

function bond(
  c: Common,
  b: { price: number; chg: number; coupon: number; ytm: number; maturity: string; duration: number; rating?: string; issuerType: BondAsset["bond"]["issuerType"]; issuer: string },
): BondAsset {
  return {
    ...base(c, [SRC.market, SRC.filings]),
    identifier: { kind: "isin", value: c.ticker },
    class: "bond",
    bond: {
      cleanPrice: at(m(b.price, c.currency)),
      change1d: at(r(b.chg)),
      coupon: r(b.coupon),
      yieldToMaturity: at(r(b.ytm)),
      maturity: isoDate(b.maturity),
      duration: at(b.duration),
      ...(b.rating ? { rating: at(b.rating, SRC.news, daysAgo(120)) } : {}),
      issuerType: b.issuerType,
      issuer: b.issuer,
    },
  };
}

function crypto(c: Common, k: { price: number; chg: number; vol24hB: number; mcapB: number; vol: number; supply?: string }): CryptoAsset {
  return {
    ...base(c, [SRC.market]),
    class: "crypto",
    crypto: {
      price: at(m(k.price, c.currency)),
      change1d: at(r(k.chg)),
      volume24h: at(m(k.vol24hB * 1e9, c.currency)),
      marketCap: at(m(k.mcapB * 1e9, c.currency)),
      volatility30d: at(r(k.vol)),
      ...(k.supply ? { circulatingSupply: at({ value: k.supply }) } : {}),
    },
  };
}

function privateCo(
  c: Common,
  p: { valuationM?: number; round: string; roundDate: string; stage: PrivateCompanyAsset["privateCo"]["stage"]; sector: string; investors: string[]; employees?: number },
): PrivateCompanyAsset {
  const asOf = daysAgo(20);
  return {
    ...base({ ...c }, [SRC.privateMarkets, SRC.news], asOf),
    identifier: { kind: "internal", value: c.ticker },
    class: "private_company",
    privateCo: {
      ...(p.valuationM !== undefined ? { lastValuation: at(m(p.valuationM * 1e6, c.currency), SRC.privateMarkets, daysAgo(140)) } : {}),
      lastRound: p.round,
      lastRoundDate: isoDate(p.roundDate),
      stage: p.stage,
      sector: p.sector,
      investors: p.investors,
      ...(p.employees !== undefined ? { employees: at(p.employees, SRC.privateMarkets, asOf) } : {}),
    },
  };
}

function realEstate(
  c: Common,
  re: { valueM: number; type: RealEstateAsset["realEstate"]["propertyType"]; location: string; cap?: number; occ?: number; method: string },
): RealEstateAsset {
  const asOf = daysAgo(44);
  return {
    ...base(c, [SRC.valuations], asOf),
    identifier: { kind: "internal", value: c.ticker },
    class: "real_estate",
    realEstate: {
      estimatedValue: at(m(re.valueM * 1e6, c.currency), SRC.valuations, asOf),
      propertyType: re.type,
      location: re.location,
      ...(re.cap !== undefined ? { capRate: at(r(re.cap), SRC.valuations, asOf) } : {}),
      ...(re.occ !== undefined ? { occupancy: at(r(re.occ), SRC.valuations, asOf) } : {}),
      valuationMethod: re.method,
    },
  };
}

const NA = "North America" as const;
const EU = "Europe" as const;
const ME = "Middle East" as const;
const GL = "Global" as const;
const XS = "Sample Exchange (US)";

export const assets: Asset[] = [
  // ---- Equities (10) ----
  equity({ id: "eq_nvli", name: "Northvale Industrial", ticker: "NVLI", market: XS, region: NA, country: "US", currency: USD, description: "Diversified manufacturer of industrial automation equipment and components." },
    { price: 148.32, chg: 0.0062, mcapB: 41.2, pe: 18.4, dy: 0.0185, vol: 0.21, sector: "Industrials", revB: 14.6, margin: 0.112 }),
  equity({ id: "eq_hldu", name: "Halden Utilities", ticker: "HLDU", market: XS, region: NA, country: "US", currency: USD, description: "Regulated electricity and gas distribution across three US states." },
    { price: 62.15, chg: -0.0021, mcapB: 28.9, pe: 16.1, dy: 0.0462, vol: 0.112, sector: "Utilities", revB: 9.8, margin: 0.138 }),
  equity({ id: "eq_crvp", name: "Corvane Pharma", ticker: "CRVP", market: "Sample Exchange (UK)", region: EU, country: "UK", currency: GBP, description: "Specialty pharmaceuticals focused on respiratory and immunology." },
    { price: 24.8, chg: -0.0184, mcapB: 18.3, pe: 22.7, dy: 0.0241, vol: 0.264, sector: "Health Care", revB: 6.1, margin: 0.148 }),
  equity({ id: "eq_mrtg", name: "Meridian Telecom Group", ticker: "MRTG", market: XS, region: NA, country: "US", currency: USD, description: "Fixed-line and mobile network operator with a fibre build-out programme." },
    { price: 38.44, chg: 0.0013, mcapB: 52.6, pe: 12.9, dy: 0.0514, vol: 0.124, sector: "Communication Services", revB: 31.2, margin: 0.094 }),
  equity({ id: "eq_asts", name: "Asterion Semiconductors", ticker: "ASTS", market: XS, region: NA, country: "US", currency: USD, description: "Designs power-management and analog chips for data centres and vehicles." },
    { price: 212.6, chg: 0.0347, mcapB: 96.4, pe: 41.3, vol: 0.468, sector: "Information Technology", revB: 11.9, margin: 0.214 }),
  equity({ id: "eq_qsrp", name: "Qasr Petrochemicals", ticker: "QSRP", market: "Sample Exchange (Riyadh)", region: ME, country: "SA", currency: SAR, description: "Integrated producer of polymers and specialty chemicals." },
    { price: 86.4, chg: -0.0068, mcapB: 61.8, pe: 14.2, dy: 0.0538, vol: 0.198, sector: "Materials", revB: 42.5, margin: 0.087 }),
  equity({ id: "eq_lmbc", name: "Lumen Bay Consumer", ticker: "LMBC", market: XS, region: NA, country: "US", currency: USD, description: "Household and personal care brands sold in 40 countries." },
    { price: 71.9, chg: 0.0008, mcapB: 33.7, pe: 19.6, dy: 0.0418, vol: 0.138, sector: "Consumer Staples", revB: 15.4, margin: 0.121 }),
  equity({ id: "eq_bwbk", name: "Brightwater Bank", ticker: "BWBK", market: "Sample Exchange (UK)", region: EU, country: "UK", currency: GBP, description: "UK retail and commercial bank with a mortgage-heavy loan book." },
    { price: 3.12, chg: 0.0091, mcapB: 21.4, pe: 7.8, dy: 0.0612, vol: 0.243, sector: "Financials" }),
  equity({ id: "eq_orxl", name: "Oryx Logistics", ticker: "ORXL", market: "Sample Exchange (Dubai)", region: ME, country: "AE", currency: AED, description: "Port-adjacent warehousing and freight forwarding across the GCC." },
    { price: 5.86, chg: 0.0121, mcapB: 14.2, pe: 15.4, dy: 0.0337, vol: 0.187, sector: "Industrials", revB: 3.9, margin: 0.166 }),
  equity({ id: "eq_kstl", name: "Kestrel Software", ticker: "KSTL", market: XS, region: NA, country: "US", currency: USD, description: "Workflow and compliance software for mid-sized financial institutions." },
    { price: 154.1, chg: -0.0226, mcapB: 22.8, pe: 54.2, vol: 0.382, sector: "Information Technology", revB: 2.4, margin: 0.098 }),

  // ---- ETFs (5) ----
  etf({ id: "etf_sdvl", name: "Sample US Dividend Leaders ETF", ticker: "SDVL", market: XS, region: NA, country: "US", currency: USD, description: "Tracks US companies with ten or more years of dividend growth." },
    { nav: 54.72, chg: 0.0011, er: 0.0035, aumB: 18.6, dy: 0.0436, vol: 0.118, holdings: 102, focus: "US dividend equities" }),
  etf({ id: "etf_sgab", name: "Sample Global Aggregate Bond ETF", ticker: "SGAB", market: XS, region: GL, country: "US", currency: USD, description: "Investment-grade government and corporate bonds, currency-hedged to USD." },
    { nav: 48.15, chg: -0.0004, er: 0.0009, aumB: 42.1, dy: 0.0352, vol: 0.054, holdings: 9840, focus: "Global investment-grade bonds" }),
  etf({ id: "etf_semk", name: "Sample Emerging Markets ETF", ticker: "SEMK", market: XS, region: GL, country: "US", currency: USD, description: "Large and mid-cap equities across 24 emerging markets." },
    { nav: 41.36, chg: -0.0093, er: 0.0011, aumB: 71.4, dy: 0.0261, vol: 0.172, holdings: 1420, focus: "Emerging-market equities" }),
  etf({ id: "etf_sgcc", name: "Sample GCC Equity ETF", ticker: "SGCC", market: "Sample Exchange (Dubai)", region: ME, country: "AE", currency: AED, description: "Listed equities across the six Gulf Cooperation Council markets." },
    { nav: 18.94, chg: 0.0047, er: 0.0055, aumB: 1.8, dy: 0.0329, vol: 0.149, holdings: 86, focus: "GCC equities" }),
  etf({ id: "etf_sstb", name: "Sample Short Treasury ETF", ticker: "SSTB", market: XS, region: NA, country: "US", currency: USD, description: "Sovereign bills and notes maturing within 12 months." },
    { nav: 100.42, chg: 0.0001, er: 0.0007, aumB: 24.9, dy: 0.0418, vol: 0.006, holdings: 38, focus: "Short-dated sovereign debt" }),

  // ---- Bonds (5) ----
  bond({ id: "bd_sova31", name: "Sample Sovereign A 4.25% 2031", ticker: "XS0000000A31", region: NA, country: "US", currency: USD, description: "Fixed-rate sovereign note, semi-annual coupon." },
    { price: 99.12, chg: -0.0008, coupon: 0.0425, ytm: 0.0446, maturity: "2031-05-15", duration: 4.1, rating: "AA+", issuerType: "sovereign", issuer: "Sample Sovereign A" }),
  bond({ id: "bd_nvli29", name: "Northvale Industrial 5.10% 2029", ticker: "XS0000000N29", region: NA, country: "US", currency: USD, description: "Senior unsecured corporate bond." },
    { price: 101.35, chg: 0.0003, coupon: 0.051, ytm: 0.0461, maturity: "2029-09-01", duration: 2.6, rating: "A-", issuerType: "corporate", issuer: "Northvale Industrial" }),
  bond({ id: "bd_sovb34", name: "Sample Sovereign B 3.75% 2034", ticker: "XS0000000B34", region: EU, country: "UK", currency: GBP, description: "Conventional sovereign bond, semi-annual coupon." },
    { price: 94.8, chg: -0.0015, coupon: 0.0375, ytm: 0.0452, maturity: "2034-01-22", duration: 6.7, rating: "AA", issuerType: "sovereign", issuer: "Sample Sovereign B" }),
  bond({ id: "bd_gcc30", name: "Sample GCC Sukuk 4.60% 2030", ticker: "XS0000000G30", region: ME, country: "AE", currency: USD, description: "Asset-backed sukuk with periodic profit distributions." },
    { price: 100.6, chg: 0.0002, coupon: 0.046, ytm: 0.0443, maturity: "2030-03-10", duration: 3.2, rating: "A+", issuerType: "sukuk", issuer: "Sample GCC Issuer" }),
  bond({ id: "bd_hldu33", name: "Halden Utilities 4.80% 2033", ticker: "XS0000000H33", region: NA, country: "US", currency: USD, description: "First-mortgage bond secured on distribution assets." },
    { price: 98.9, chg: -0.0006, coupon: 0.048, ytm: 0.0498, maturity: "2033-06-30", duration: 5.8, rating: "BBB+", issuerType: "corporate", issuer: "Halden Utilities" }),

  // ---- Crypto (3) — restricted in some jurisdictions to exercise out-of-coverage (Q10) ----
  crypto({ id: "cr_lgl", name: "Ledgerline", ticker: "LGL", market: "Sample Digital Asset Venue", region: GL, country: "OTHER", currency: USD, description: "Proof-of-stake settlement network (fictional).", restrictedIn: ["SA"] },
    { price: 61240.5, chg: -0.0312, vol24hB: 28.4, mcapB: 1192.6, vol: 0.52, supply: "19473210.50000000" }),
  crypto({ id: "cr_vnt", name: "Vaultnet", ticker: "VNT", market: "Sample Digital Asset Venue", region: GL, country: "OTHER", currency: USD, description: "Smart-contract platform token (fictional).", restrictedIn: ["SA"] },
    { price: 2384.12, chg: -0.0457, vol24hB: 11.9, mcapB: 286.4, vol: 0.64, supply: "120148302.71840000" }),
  crypto({ id: "cr_susd", name: "Sample Stable USD", ticker: "SUSD", market: "Sample Digital Asset Venue", region: GL, country: "OTHER", currency: USD, description: "Fiat-referenced token designed to track USD (fictional).", restrictedIn: ["SA", "UK"] },
    { price: 0.9998, chg: 0.0001, vol24hB: 41.2, mcapB: 104.7, vol: 0.004 }),

  // ---- Private companies (4) ----
  privateCo({ id: "pc_tess", name: "Tessellate Systems", ticker: "PC-TESS", region: EU, country: "UK", currency: GBP, description: "Warehouse automation software and hardware integration." },
    { valuationM: 640, round: "Series B", roundDate: "2026-06-12", stage: "Series B", sector: "Industrial technology", investors: ["Harbourline Ventures", "Cobalt Peak Capital"], employees: 310 }),
  privateCo({ id: "pc_sand", name: "Sandline Agritech", ticker: "PC-SAND", region: ME, country: "AE", currency: USD, description: "Controlled-environment farming for arid climates." },
    { valuationM: 85, round: "Series A", roundDate: "2026-02-03", stage: "Series A", sector: "Agriculture", investors: ["Dune Partners", "Gulf Horizon Fund"], employees: 74 }),
  privateCo({ id: "pc_nlh", name: "Northlight Health", ticker: "PC-NLH", region: NA, country: "US", currency: USD, description: "Remote monitoring for post-operative care." },
    { round: "Seed", roundDate: "2025-11-20", stage: "Seed", sector: "Health care services", investors: ["First Mile Capital"], employees: 22 }),
  privateCo({ id: "pc_plx", name: "Parallax Freight", ticker: "PC-PLX", region: NA, country: "US", currency: USD, description: "Digital freight brokerage for mid-market shippers." },
    { valuationM: 2100, round: "Growth", roundDate: "2026-08-28", stage: "Growth", sector: "Logistics", investors: ["Stonebridge Growth", "Harbourline Ventures", "Meridian Family Office"], employees: 920 }),

  // ---- Real estate (3) ----
  realEstate({ id: "re_mlp", name: "Marina Logistics Park", ticker: "RE-MLP", region: ME, country: "AE", currency: AED, description: "Grade-A logistics park near a major container port." },
    { valueM: 412, type: "Logistics", location: "Dubai, UAE", cap: 0.0725, occ: 0.96, method: "Income capitalisation, independent appraisal" }),
  realEstate({ id: "re_cqo", name: "Canary Quay Offices", ticker: "RE-CQO", region: EU, country: "UK", currency: GBP, description: "Multi-let office building in a London financial district." },
    { valueM: 186, type: "Office", location: "London, UK", cap: 0.0612, occ: 0.81, method: "Comparable sales and discounted cash flow" }),
  realEstate({ id: "re_amf", name: "Austin Multifamily Fund I", ticker: "RE-AMF", region: NA, country: "US", currency: USD, description: "Portfolio of four garden-style apartment communities." },
    { valueM: 248, type: "Residential", location: "Austin, Texas, US", cap: 0.0548, occ: 0.93, method: "Income capitalisation, internal model" }),
];

export const assetById = new Map(assets.map((a) => [a.id, a]));
export function getAsset(id: string): Asset {
  const a = assetById.get(id as AssetId);
  if (!a) throw new Error(`Unknown fixture asset ${id}`);
  return a;
}
