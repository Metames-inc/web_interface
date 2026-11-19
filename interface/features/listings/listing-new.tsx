"use client";

import { useState } from "react";
import { Page, PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { useInvalidateAccount } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { fromMajor } from "@/lib/money/money";
import { useAppRouter } from "@/lib/nav";
import { cn } from "@/lib/utils/cn";
import { ccy, isoDate, type AssetDocument, type Jurisdiction, type Listing } from "@/types";
import { requiredDocuments, offeringRegimes } from "./requirements";

const STEPS = ["Asset", "Ownership", "Offering", "Documents", "Review"] as const;

export function ListingNew() {
  const r = useRepositories();
  const router = useAppRouter();
  const toast = useToast();
  const invalidate = useInvalidateAccount();
  const [step, setStep] = useState(0);
  const [cls, setCls] = useState<Listing["assetClass"]>("real_estate");
  const [jur, setJur] = useState<Jurisdiction>("AE");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [structure, setStructure] = useState("");
  const [acquired, setAcquired] = useState("");
  const [valuation, setValuation] = useState("");
  const [raise, setRaise] = useState("");
  const [minTicket, setMinTicket] = useState("25000");
  const [regime, setRegime] = useState(offeringRegimes(jur)[0]!.value);
  const [docs, setDocs] = useState<Record<string, string>>({});
  const [attest, setAttest] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const req = requiredDocuments(cls, jur);
  const usd = ccy("USD");

  const valid = [title.trim() && desc.trim(), structure.trim() && acquired, Number(valuation) > 0 && Number(raise) > 0 && Number(minTicket) > 0, true, attest][step];

  const build = (): Omit<Listing, "id" | "status" | "reviewNotes" | "createdAt" | "updatedAt" | "assetId"> => ({
    title, assetClass: cls, jurisdiction: jur, description: desc, legalStructure: structure,
    ...(acquired ? { acquiredAt: isoDate(acquired) } : {}),
    valuation: fromMajor(Number(valuation), usd), targetRaise: fromMajor(Number(raise), usd), minTicket: fromMajor(Number(minTicket), usd),
    offeringRegime: offeringRegimes(jur).find((o) => o.value === regime)?.label ?? regime,
    eligibleInvestors: offeringRegimes(jur).find((o) => o.value === regime)?.investors ?? [],
    documents: req.map((d, i): AssetDocument => ({ id: `new_${i}`, title: d.title, kind: d.kind, issuedBy: docs[d.kind] ? "Uploaded by owner" : "Not provided", status: docs[d.kind] ? "pending" : "missing", access: d.access, required: d.required, jurisdiction: jur })),
  });

  return (
    <Page className="max-w-3xl">
      <PageHeader title="List an asset" description="Private placement only. Visible to fully verified, eligible investors after compliance review." />
      <div className="flex flex-col gap-2">
        <p className="text-13 text-text-muted">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
        <div className="flex gap-1" aria-hidden>{STEPS.map((s, i) => <span key={s} className={cn("h-1 flex-1 rounded-full", i <= step ? "bg-accent" : "bg-surface-hover")} />)}</div>
      </div>
      <Card>
        <CardBody className="flex flex-col gap-4">
          {step === 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Asset type">{({ id }) => <Select id={id} value={cls} onValueChange={(v) => setCls(v as Listing["assetClass"])} options={[{ value: "real_estate", label: "Real estate" }, { value: "private_company", label: "Shares in a private company (private equity)" }]} />}</Field>
              <Field label="Country where the asset is located">{({ id }) => <Select id={id} value={jur} onValueChange={(v) => { setJur(v as Jurisdiction); setRegime(offeringRegimes(v as Jurisdiction)[0]!.value); }} options={(["AE", "UK", "US", "DE", "FR"] as Jurisdiction[]).map((j) => ({ value: j, label: j === "AE" ? "United Arab Emirates" : j === "UK" ? "United Kingdom" : j === "US" ? "United States" : j === "DE" ? "Germany" : "France" }))} />}</Field>
              <Field label="Name" className="sm:col-span-2">{({ id }) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={cls === "real_estate" ? "e.g. Jumeirah Village Townhouses" : "e.g. Sample Robotics Ltd"} />}</Field>
              <Field label="Description" className="sm:col-span-2">{({ id }) => <Textarea id={id} rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />}</Field>
            </div>
          )}
          {step === 1 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Legal structure" hint={cls === "real_estate" ? "Assets held personally must be moved into an SPV before they can be offered." : "Company type and registry."} className="sm:col-span-2">{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} value={structure} onChange={(e) => setStructure(e.target.value)} placeholder={cls === "real_estate" ? "e.g. Freehold held by a DIFC SPV" : "e.g. ADGM private company limited by shares"} />}</Field>
              <Field label={cls === "real_estate" ? "Date acquired" : "Date of incorporation"}>{({ id }) => <Input id={id} type="date" value={acquired} onChange={(e) => setAcquired(e.target.value)} />}</Field>
            </div>
          )}
          {step === 2 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Current valuation (USD)" hint="Must be supported by an independent valuation.">{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} inputMode="numeric" value={valuation} onChange={(e) => setValuation(e.target.value.replace(/\D/g, ""))} />}</Field>
              <Field label="Amount to raise (USD)">{({ id }) => <Input id={id} inputMode="numeric" value={raise} onChange={(e) => setRaise(e.target.value.replace(/\D/g, ""))} />}</Field>
              <Field label="Minimum investment (USD)">{({ id }) => <Input id={id} inputMode="numeric" value={minTicket} onChange={(e) => setMinTicket(e.target.value.replace(/\D/g, ""))} />}</Field>
              <Field label="Offering regime" hint="Determines who may invest.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={regime} onValueChange={setRegime} options={offeringRegimes(jur).map((o) => ({ value: o.value, label: o.label }))} />}</Field>
              <p className="text-12 text-text-muted sm:col-span-2">Eligible investors: {offeringRegimes(jur).find((o) => o.value === regime)?.investors.join(", ")}.</p>
            </div>
          )}
          {step === 3 && (
            <ul className="flex flex-col gap-3">
              {req.map((d) => (
                <li key={d.kind} className="flex flex-col gap-1">
                  <Field label={`${d.title}${d.required ? "" : " (optional)"}`} {...(docs[d.kind] ? { hint: `Selected: ${docs[d.kind]}. Not uploaded in this preview.` } : d.note ? { hint: d.note } : {})}>
                    {({ id, describedBy }) => <input id={id} aria-describedby={describedBy} type="file" accept=".pdf,image/*" onChange={(e) => setDocs((s) => ({ ...s, [d.kind]: e.target.files?.[0]?.name ?? "" }))} className="text-13 text-text-secondary file:mr-3 file:h-(--control-h-sm) file:rounded-sm file:border file:border-border-strong file:bg-surface-raised file:px-2 file:text-13 file:text-text-primary" />}
                  </Field>
                </li>
              ))}
              <p className="text-12 text-text-muted">You can save a draft with documents missing; submission needs every required document.</p>
            </ul>
          )}
          {step === 4 && (
            <div className="flex flex-col gap-3 text-13">
              <dl className="grid grid-cols-[minmax(0,9rem)_1fr] gap-x-4 gap-y-1.5">
                <dt className="text-text-muted">Asset</dt><dd>{title} ({cls === "real_estate" ? "real estate" : "private company"}, {jur})</dd>
                <dt className="text-text-muted">Structure</dt><dd>{structure}</dd>
                <dt className="text-text-muted">Raise</dt><dd>USD {Number(raise).toLocaleString("en-US")} at USD {Number(valuation).toLocaleString("en-US")}, minimum USD {Number(minTicket).toLocaleString("en-US")}</dd>
                <dt className="text-text-muted">Regime</dt><dd>{offeringRegimes(jur).find((o) => o.value === regime)?.label}</dd>
                <dt className="text-text-muted">Documents</dt><dd>{req.filter((d) => docs[d.kind]).length} of {req.length} provided</dd>
              </dl>
              <Checkbox checked={attest} onCheckedChange={setAttest} label="I confirm I own or am authorised to offer this asset, the information is accurate, and I accept the platform's listing terms." />
            </div>
          )}
          {error && <p role="alert" className="text-13 text-negative">{error}</p>}
        </CardBody>
      </Card>
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
        {step < STEPS.length - 1 ? (
          <Button variant="primary" disabled={!valid} onClick={() => setStep(step + 1)}>Continue</Button>
        ) : (
          <Button variant="primary" disabled={!valid} onClick={async () => {
            try {
              const l = await r.listings.create(build());
              await invalidate();
              toast({ title: "Listing saved as draft", description: "Submit it for compliance review when every required document is attached." });
              router.push(`/listings/${l.id}`);
            } catch (e) { setError((e as Error).message); }
          }}>Save listing</Button>
        )}
      </div>
    </Page>
  );
}
