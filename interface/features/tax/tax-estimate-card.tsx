"use client";

import { useState } from "react";
import { Num } from "@/components/domain/values";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { AppLink } from "@/lib/nav";
import { useKyc } from "@/lib/data/hooks";
import { estimateTax, RESIDENCE_CURRENCY, TAX_YEAR, type IncomeKind } from "@/lib/tax/estimate";
import { fromMajor } from "@/lib/money/money";
import { SUPPORTED_JURISDICTIONS, JURISDICTION_LABEL, ccy, type Asset, type SupportedJurisdiction } from "@/types";

/** Indicative tax on selling or receiving income from this asset, by the user's residency (D26). */
export function TaxEstimateCard({ asset, defaultGain }: { asset: Asset; defaultGain?: number }) {
  const { data: kyc } = useKyc();
  const residency = kyc?.tax.residency;
  const supported = residency && (SUPPORTED_JURISDICTIONS as readonly string[]).includes(residency);
  const [kind, setKind] = useState<IncomeKind>("capital_gain");
  const [amount, setAmount] = useState(String(Math.round(defaultGain ?? 10_000)));
  const [years, setYears] = useState("2");
  if (!kyc) return null;
  if (!supported) {
    return (
      <Card>
        <CardHeader title="Tax estimate" />
        <CardBody><p className="text-13 text-text-secondary">Tax estimates are available for residents of the US, UK, Germany, France and the UAE. <AppLink href="/settings?tab=tax" className="text-accent-text underline">Set your tax residency</AppLink>.</p></CardBody>
      </Card>
    );
  }
  const res = residency as SupportedJurisdiction;
  const cur = RESIDENCE_CURRENCY[res];
  const est = estimateTax({
    residency: res,
    kind,
    amount: Number(amount) || 0,
    holdingDays: Math.round((Number(years) || 0) * 365),
    assetClass: asset.class,
    sourceCountry: asset.country,
    isEquityFund: asset.class === "etf" && !asset.name.toLowerCase().includes("bond") && !asset.name.toLowerCase().includes("treasury"),
    profile: kyc.tax,
  });
  const m = (n: number) => ({ kind: "money" as const, value: fromMajor(n, ccy(cur)) });
  return (
    <Card>
      <CardHeader title="Tax estimate" description={`Resident in ${JURISDICTION_LABEL[res]} · ${TAX_YEAR} rules · indicative, not tax advice`} />
      <CardBody className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Income type">{({ id }) => <Select id={id} value={kind} onValueChange={(v) => setKind(v as IncomeKind)} options={[{ value: "capital_gain", label: "Gain on sale" }, { value: "dividend", label: asset.class === "real_estate" ? "Distribution" : "Dividend" }]} />}</Field>
          <Field label={`Amount (${cur})`}>{({ id }) => <Input id={id} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />}</Field>
          <Field label="Holding period (years)">{({ id }) => <Input id={id} inputMode="decimal" value={years} onChange={(e) => setYears(e.target.value)} />}</Field>
        </div>
        <table className="w-full text-13">
          <caption className="sr-only">Tax calculation</caption>
          <tbody>
            {est.withholding > 0 && <tr className="border-b border-border"><th scope="row" className="py-1.5 text-left font-normal text-text-secondary">Withholding at source ({asset.country})</th><td className="py-1.5 text-right tabular"><Num value={m(est.withholding)} /></td></tr>}
            {est.lines.map((l) => (
              <tr key={l.label} className="border-b border-border"><th scope="row" className="py-1.5 text-left font-normal text-text-secondary">{l.label}{l.rate !== undefined && <span className="text-text-muted"> · <Num value={{ kind: "pct", value: l.rate, digits: l.rate * 100 % 1 ? 3 : 1 }} /></span>}</th><td className="py-1.5 text-right tabular"><Num value={m(l.amount)} /></td></tr>
            ))}
            {est.foreignCredit > 0 && <tr className="border-b border-border"><th scope="row" className="py-1.5 text-left font-normal text-text-secondary">Foreign tax credit</th><td className="py-1.5 text-right tabular">−<Num value={m(est.foreignCredit)} /></td></tr>}
            <tr><th scope="row" className="py-1.5 text-left font-medium">Total tax</th><td className="py-1.5 text-right font-medium tabular"><Num value={m(est.totalTax)} /></td></tr>
            <tr><th scope="row" className="py-1.5 text-left font-medium">You keep</th><td className="py-1.5 text-right font-medium tabular"><Num value={m(est.net)} /></td></tr>
          </tbody>
        </table>
        {est.reliefs.length > 0 && (
          <div><h4 className="mb-1 text-12 font-medium tracking-wide text-positive uppercase">Reliefs applied</h4><ul className="flex flex-col gap-1 text-13 text-text-primary">{est.reliefs.map((r) => <li key={r}>· {r}</li>)}</ul></div>
        )}
        <ul className="flex flex-col gap-1 text-12 text-text-muted">{est.notes.map((n) => <li key={n}>{n}</li>)}</ul>
      </CardBody>
    </Card>
  );
}
