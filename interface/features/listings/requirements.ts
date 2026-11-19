import type { AssetDocument, Jurisdiction, Listing } from "@/types";

/**
 * Document checklist per asset type and country (owner request). ASSUMPTION — needs legal review.
 */
export function requiredDocuments(cls: Listing["assetClass"], j: Jurisdiction): { kind: string; title: string; required: boolean; access: AssetDocument["access"]; note?: string }[] {
  if (cls === "real_estate") {
    const title: Record<string, string> = { AE: "Title deed (Dubai Land Department / ADGM)", UK: "Title register (HM Land Registry)", US: "Recorded deed and owner's title insurance", DE: "Land register extract (Grundbuchauszug)", FR: "Title deed (acte authentique) and land registry extract" };
    return [
      { kind: "title_deed", title: title[j] ?? "Title document", required: true, access: "kyc_advanced" },
      { kind: "valuation", title: "Independent valuation (RICS or equivalent, under 6 months old)", required: true, access: "kyc_enhanced" },
      { kind: "incorporation", title: "SPV incorporation documents", required: true, access: "kyc_advanced", note: "Assets must be held by a company or SPV before they are offered." },
      { kind: "lease_schedule", title: j === "AE" ? "Tenancy contracts (Ejari)" : "Tenancy schedule and leases", required: true, access: "kyc_enhanced" },
      { kind: "encumbrance", title: "Mortgage and encumbrance statement", required: true, access: "kyc_enhanced" },
      ...(j === "UK" ? [{ kind: "epc", title: "Energy performance certificate", required: true, access: "public" as const }] : []),
      ...(j === "DE" || j === "FR" ? [{ kind: "energy", title: j === "DE" ? "Energieausweis" : "Diagnostic de performance énergétique (DPE)", required: true, access: "public" as const }] : []),
      { kind: "insurance", title: "Property insurance policy", required: false, access: "kyc_enhanced" },
    ];
  }
  return [
    { kind: "incorporation", title: "Certificate of incorporation and constitution", required: true, access: "kyc_advanced" },
    { kind: "cap_table", title: "Capitalisation table", required: true, access: "kyc_enhanced" },
    { kind: "financials", title: "Financial statements (audited if available, last 2 years)", required: true, access: "kyc_enhanced" },
    { kind: "im", title: "Information memorandum / pitch deck", required: true, access: "kyc_enhanced" },
    { kind: "sha", title: "Shareholders' agreement", required: true, access: "nda" },
    { kind: "board_resolution", title: "Board resolution approving the issue or transfer", required: true, access: "kyc_enhanced" },
    { kind: "ubo", title: "Beneficial ownership register", required: true, access: "nda" },
  ];
}

export function offeringRegimes(j: Jurisdiction): { value: string; label: string; investors: string[] }[] {
  switch (j) {
    case "US":
      return [
        { value: "reg_d_506c", label: "SEC Reg D Rule 506(c)", investors: ["Verified accredited investors"] },
        { value: "reg_d_506b", label: "SEC Reg D Rule 506(b) (no general solicitation)", investors: ["Accredited investors with a pre-existing relationship"] },
      ];
    case "UK":
      return [{ value: "uk_fpo", label: "Financial promotion exemptions (FPO Art. 48/50A)", investors: ["Certified high-net-worth", "Self-certified sophisticated"] }];
    case "DE":
    case "FR":
      return [
        { value: "ecsp", label: "EU crowdfunding (ECSP), up to EUR 5M per 12 months", investors: ["Professional clients", "Non-sophisticated investors who passed the knowledge test"] },
        { value: "prospectus_exempt", label: "Prospectus exemption: qualified investors only", investors: ["Qualified / professional investors"] },
      ];
    case "AE":
    default:
      return [{ value: "dfsa_exempt", label: "Exempt offer to professional clients (DFSA / ADGM)", investors: ["Professional (AE)"] }];
  }
}
