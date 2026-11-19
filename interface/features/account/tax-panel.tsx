"use client";

import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Checkbox, Switch } from "@/components/ui/checkbox";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingBlock } from "@/components/ui/skeleton";
import { useInvalidateAccount, useKyc } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { dividendWithholdingRate, TAX_YEAR, VAT_ON_FEES } from "@/lib/tax/estimate";
import { formatDate, formatPct } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { AppLink } from "@/lib/nav";
import { ShieldCheck } from "lucide-react";
import { JURISDICTION_LABEL, SUPPORTED_JURISDICTIONS, type Jurisdiction, type SupportedJurisdiction, type TaxProfile } from "@/types";

export function TaxPanel() {
  const { data: kyc, isLoading } = useKyc();
  const r = useRepositories();
  const invalidate = useInvalidateAccount();
  if (isLoading || !kyc) return <LoadingBlock rows={6} />;
  const t = kyc.tax;
  const save = async (patch: Partial<TaxProfile>) => { await r.compliance.updateTax(patch); await invalidate(); };
  const res = t.residency;
  const supported = res && (SUPPORTED_JURISDICTIONS as readonly string[]).includes(res);
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Tax residency and status" description={`Used for compliance checks, withholding rates and tax estimates (${TAX_YEAR} rules).`} />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          {t.residencySource === "verified" ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-13 font-medium">Country of tax residence</span>
              <span className="flex flex-wrap items-center gap-2 text-14">{res ? JURISDICTION_LABEL[res] : "Not set"}<Badge tone="positive"><ShieldCheck strokeWidth={1.5} aria-hidden />Verified</Badge></span>
              <span className="text-12 text-text-muted">Fixed by your verified proof of address{t.residencyVerifiedAt ? ` on ${formatDate(t.residencyVerifiedAt, { timeZone: "UTC" })}` : ""}. To change it, verify a new address in <AppLink href="/settings/verification" className="text-accent-text underline">Verification</AppLink>.</span>
            </div>
          ) : (
            <Field label="Country of tax residence" hint="Self-declared while you explore. It is fixed to your verified country once Advanced verification is approved.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={res ?? "none"} onValueChange={async (v) => { await save({ residency: v === "none" ? null : (v as Jurisdiction) }); await r.user.saveOnboarding({ residency: v === "none" ? null : (v as Jurisdiction) }); await invalidate(); }} options={[{ value: "none", label: "Not set" }, ...(["US", "UK", "DE", "FR", "AE", "SA", "OTHER"] as Jurisdiction[]).map((j) => ({ value: j, label: JURISDICTION_LABEL[j] }))]} />}</Field>
          )}
          <Field label="Income tax band" hint="Determines the rate used in estimates.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={t.incomeBand} onValueChange={(v) => void save({ incomeBand: v as TaxProfile["incomeBand"] })} options={[{ value: "basic", label: "Basic" }, { value: "higher", label: "Higher" }, { value: "additional", label: "Additional / top" }]} />}</Field>
          <Field label="Tax identification number" hint="Stored masked. Not sent anywhere in this preview.">{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} defaultValue={t.tinMasked ?? ""} placeholder="e.g. last 4 digits only" onBlur={(e) => e.target.value && void save({ tinMasked: `•••• ${e.target.value.slice(-4)}` })} />}</Field>
          <Field label="FATCA / CRS self-certification">{({ id }) => <Select id={id} value={t.selfCertification} onValueChange={(v) => void save({ selfCertification: v as TaxProfile["selfCertification"] })} options={[{ value: "none", label: "Not provided" }, { value: "w9", label: "W-9 (US person)" }, { value: "w8ben", label: "W-8BEN (non-US person, treaty rate)" }, { value: "crs", label: "CRS self-certification" }]} />}</Field>
          <div className="sm:col-span-2 flex flex-col gap-3">
            <Switch label="I am a US person for tax purposes" description="US citizens and green-card holders are taxed by the US wherever they live." checked={t.usPerson} onCheckedChange={(v) => void save({ usPerson: v })} />
            {res === "UK" && <Checkbox checked={t.wrappers.includes("uk_isa")} onCheckedChange={(v) => void save({ wrappers: v ? ["uk_isa"] : ["none"] })} label="Hold investments in a Stocks and Shares ISA" description="Gains and dividends inside an ISA are not taxed in the UK." />}
            {res === "FR" && <Checkbox checked={t.wrappers.includes("fr_pea")} onCheckedChange={(v) => void save({ wrappers: v ? ["fr_pea"] : ["none"] })} label="Hold EU equities in a PEA" description="After 5 years, gains are exempt from income tax; social charges still apply." />}
          </div>
        </CardBody>
      </Card>
      {supported && (
        <Card>
          <CardHeader title={`What applies to you in ${JURISDICTION_LABEL[res!]}`} />
          <CardBody>
            <table className="w-full text-13">
              <caption className="sr-only">Withholding and VAT</caption>
              <tbody>
                {(["US", "UK", "SA"] as Jurisdiction[]).map((src) => (
                  <tr key={src} className="border-b border-border"><th scope="row" className="py-1.5 text-left font-normal text-text-secondary">Withholding on dividends from {JURISDICTION_LABEL[src]}</th><td className="py-1.5 text-right tabular">{formatPct(dividendWithholdingRate(src, res as SupportedJurisdiction, t.selfCertification), { digits: 0 })}</td></tr>
                ))}
                <tr><th scope="row" className="py-1.5 text-left font-normal text-text-secondary">VAT on platform fees (not on investment income)</th><td className="py-1.5 text-right tabular">{formatPct(VAT_ON_FEES[res as SupportedJurisdiction], { digits: 0 })}</td></tr>
              </tbody>
            </table>
            <p className="mt-3 text-12 text-text-muted">Indicative only. Rates change; confirm with a tax adviser.</p>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
