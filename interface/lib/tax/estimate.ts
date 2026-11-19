/**
 * Indicative personal tax estimates for US, UK, DE, FR, AE residents (D26).
 * ASSUMPTION — 2025 tax-year rules, simplified, single filer; needs review by a tax adviser.
 * Investment returns are not subject to VAT; VAT applies only to platform fees (see vatOnFeeRate).
 */
import type { AssetClass, Jurisdiction, SupportedJurisdiction, TaxProfile } from "@/types";

export const TAX_YEAR = "2025";

export type IncomeKind = "capital_gain" | "dividend";
export interface TaxInput {
  residency: SupportedJurisdiction;
  kind: IncomeKind;
  /** Gain or dividend in the residence currency (major units). */
  amount: number;
  holdingDays: number;
  assetClass: AssetClass;
  /** Country where the asset or dividend source is located. */
  sourceCountry: Jurisdiction;
  isEquityFund?: boolean;
  profile: Pick<TaxProfile, "wrappers" | "incomeBand" | "selfCertification">;
  /** Allowance already used this tax year, residence currency. */
  allowanceUsed?: number;
}

export interface TaxLine {
  label: string;
  rate?: number;
  amount: number;
}
export interface TaxEstimate {
  currency: "USD" | "GBP" | "EUR" | "AED";
  taxable: number;
  lines: TaxLine[];
  withholding: number;
  foreignCredit: number;
  totalTax: number;
  net: number;
  reliefs: string[];
  notes: string[];
}

export const RESIDENCE_CURRENCY: Record<SupportedJurisdiction, TaxEstimate["currency"]> = { US: "USD", UK: "GBP", DE: "EUR", FR: "EUR", AE: "AED" };

/** VAT on platform fees (financial returns themselves are VAT-exempt). US has no federal VAT. */
export const VAT_ON_FEES: Record<SupportedJurisdiction, number> = { US: 0, UK: 0.2, DE: 0.19, FR: 0.2, AE: 0.05 };

/** Dividend withholding at source for individuals; treaty rate applies with a valid W-8BEN where relevant. */
export function dividendWithholdingRate(source: Jurisdiction, residency: SupportedJurisdiction, selfCert: TaxProfile["selfCertification"]): number {
  if (source === residency) return 0;
  switch (source) {
    case "US":
      // US–UK/DE/FR treaties: 15% on portfolio dividends with W-8BEN. No US–UAE income tax treaty.
      return ["UK", "DE", "FR"].includes(residency) && selfCert === "w8ben" ? 0.15 : 0.3;
    case "SA":
      return 0.05;
    case "DE":
      return 0.26375;
    case "FR":
      return 0.128;
    default:
      return 0; // UK and UAE levy no withholding on dividends paid to individuals
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function estimateTax(i: TaxInput): TaxEstimate {
  const lines: TaxLine[] = [];
  const reliefs: string[] = [];
  const notes: string[] = [];
  const band = i.profile.incomeBand;
  const longTerm = i.holdingDays > 365;
  let taxable = Math.max(0, i.amount);
  let tax = 0;

  const withholdingRate = i.kind === "dividend" ? dividendWithholdingRate(i.sourceCountry, i.residency, i.profile.selfCertification) : 0;
  const withholding = round2(i.amount * withholdingRate);

  switch (i.residency) {
    case "US": {
      if (i.kind === "capital_gain") {
        const rate = longTerm ? (band === "additional" ? 0.2 : 0.15) : band === "basic" ? 0.22 : band === "higher" ? 0.32 : 0.37;
        lines.push({ label: longTerm ? "Long-term capital gains tax" : "Short-term gain taxed as ordinary income", rate, amount: taxable * rate });
        if (i.assetClass === "real_estate") reliefs.push("A like-kind exchange (IRC §1031) can defer the gain on investment real estate.");
      } else {
        const rate = band === "additional" ? 0.2 : 0.15;
        lines.push({ label: "Qualified dividend tax", rate, amount: taxable * rate });
        notes.push("Assumes qualified dividends (holding period met).");
      }
      if (band !== "basic") lines.push({ label: "Net investment income tax", rate: 0.038, amount: taxable * 0.038 });
      notes.push("Federal only. State income tax is not included.");
      break;
    }
    case "UK": {
      if (i.profile.wrappers.includes("uk_isa")) {
        reliefs.push("Held in an ISA: no UK tax on gains or dividends.");
        taxable = 0;
        break;
      }
      const allowance = i.kind === "capital_gain" ? 3000 : 500;
      const used = Math.min(allowance, i.allowanceUsed ?? 0);
      const relief = Math.min(taxable, allowance - used);
      if (relief > 0) { reliefs.push(`${i.kind === "capital_gain" ? "Annual exempt amount" : "Dividend allowance"} applied: GBP ${relief.toLocaleString("en-GB")}.`); taxable -= relief; }
      const rate = i.kind === "capital_gain" ? (band === "basic" ? 0.18 : 0.24) : band === "basic" ? 0.0875 : band === "higher" ? 0.3375 : 0.3935;
      lines.push({ label: i.kind === "capital_gain" ? "Capital gains tax" : "Dividend tax", rate, amount: taxable * rate });
      break;
    }
    case "DE": {
      if (i.assetClass === "real_estate" && i.kind === "capital_gain") {
        if (i.holdingDays > 3650) { reliefs.push("Private property held for more than 10 years: gain is tax-free (§ 23 EStG)."); taxable = 0; break; }
        const rate = band === "basic" ? 0.3 : band === "higher" ? 0.42 : 0.45;
        lines.push({ label: "Income tax on private sale within 10 years", rate, amount: taxable * rate });
        lines.push({ label: "Solidarity surcharge", rate: 0.055, amount: taxable * rate * 0.055 });
        break;
      }
      if (i.isEquityFund) { reliefs.push("Equity fund partial exemption: 30% of the income is tax-free (§ 20 InvStG)."); taxable *= 0.7; }
      const allowance = Math.max(0, 1000 - (i.allowanceUsed ?? 0));
      const relief = Math.min(taxable, allowance);
      if (relief > 0) { reliefs.push(`Saver's allowance applied: EUR ${relief.toLocaleString("de-DE")}.`); taxable -= relief; }
      lines.push({ label: "Flat withholding tax (Abgeltungsteuer)", rate: 0.25, amount: taxable * 0.25 });
      lines.push({ label: "Solidarity surcharge", rate: 0.055, amount: taxable * 0.25 * 0.055 });
      notes.push("Church tax is not included.");
      break;
    }
    case "FR": {
      if (i.assetClass === "real_estate" && i.kind === "capital_gain") {
        const years = i.holdingDays / 365;
        if (years > 30) { reliefs.push("Property held for more than 30 years: fully exempt."); taxable = 0; break; }
        if (years > 22) { reliefs.push("Held for more than 22 years: exempt from income tax; social charges still apply."); lines.push({ label: "Social charges", rate: 0.172, amount: taxable * 0.172 }); break; }
        lines.push({ label: "Income tax on property gain", rate: 0.19, amount: taxable * 0.19 });
        lines.push({ label: "Social charges", rate: 0.172, amount: taxable * 0.172 });
        notes.push("Holding-period allowances between years 6 and 22 are not modelled.");
        break;
      }
      if (i.profile.wrappers.includes("fr_pea") && i.assetClass !== "crypto" && longTerm && i.holdingDays > 5 * 365) {
        reliefs.push("PEA held for more than 5 years: exempt from income tax.");
        lines.push({ label: "Social charges", rate: 0.172, amount: taxable * 0.172 });
        break;
      }
      lines.push({ label: "Flat tax (PFU): income tax", rate: 0.128, amount: taxable * 0.128 });
      lines.push({ label: "Flat tax (PFU): social charges", rate: 0.172, amount: taxable * 0.172 });
      break;
    }
    case "AE": {
      reliefs.push("No personal income or capital gains tax for individuals in the UAE.");
      notes.push("Corporate tax of 9% applies to business income above AED 375,000; personal investment income is generally outside its scope.");
      taxable = 0;
      break;
    }
  }

  tax = round2(lines.reduce((a, l) => a + l.amount, 0));
  lines.forEach((l) => (l.amount = round2(l.amount)));
  const foreignCredit = round2(Math.min(withholding, tax));
  if (withholding > 0) notes.push(`Withholding at source in ${i.sourceCountry}: ${(withholdingRate * 100).toFixed(withholdingRate * 100 % 1 ? 3 : 0)}%. A foreign tax credit is applied up to your home-country tax.`);
  const totalTax = round2(tax - foreignCredit + withholding);
  return {
    currency: RESIDENCE_CURRENCY[i.residency],
    taxable: round2(taxable),
    lines,
    withholding,
    foreignCredit,
    totalTax,
    net: round2(i.amount - totalTax),
    reliefs,
    notes: [...notes, `Rules as of the ${TAX_YEAR} tax year. Indicative estimate, not tax advice.`],
  };
}
