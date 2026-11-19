"use client";

import { CheckCircle2, Circle, Clock, XCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { KycBadge } from "@/components/domain/compliance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingBlock } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useInvalidateAccount, useKyc } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils/cn";
import { TIER_ACCESS } from "@/lib/compliance/tiers";
import { JURISDICTION_LABEL, type Jurisdiction, type KycStep, type KycTier } from "@/types";
import { Check } from "lucide-react";

const TIERS: { tier: KycTier; title: string; unlocks: string; needs: string }[] = [
  { tier: "basic", title: "Basic", unlocks: "Assistant, research, sample portfolio, public documents.", needs: "Name, date of birth, contact details, residency." },
  { tier: "advanced", title: "Advanced", unlocks: "Simulated buy and sell of listed assets, bank accounts and withdrawals, restricted documents.", needs: "Government ID, liveness check, proof of address. Sanctions and PEP screening run automatically." },
  { tier: "enhanced", title: "Enhanced", unlocks: "Private placements, data rooms, listing your own assets.", needs: "Source of funds and wealth, investor classification for your jurisdiction, supporting documents." },
];

const STATUS: Record<KycStep["status"], { icon: ReactNode; label: string; tone: "positive" | "warning" | "negative" | "neutral" }> = {
  approved: { icon: <CheckCircle2 className="size-4 text-positive" strokeWidth={1.5} aria-hidden />, label: "Approved", tone: "positive" },
  in_review: { icon: <Clock className="size-4 text-warning" strokeWidth={1.5} aria-hidden />, label: "In review", tone: "warning" },
  rejected: { icon: <XCircle className="size-4 text-negative" strokeWidth={1.5} aria-hidden />, label: "Rejected", tone: "negative" },
  not_started: { icon: <Circle className="size-4 text-text-muted" strokeWidth={1.5} aria-hidden />, label: "Not started", tone: "neutral" },
};

function FileField({ label, value, onChange }: { label: string; value: string; onChange: (name: string) => void }) {
  return (
    <Field label={label} hint={value ? `Selected: ${value}. Files are not uploaded in this preview.` : "Files are not uploaded in this preview."}>
      {({ id, describedBy }) => <input id={id} aria-describedby={describedBy} type="file" accept="image/*,.pdf" onChange={(e) => onChange(e.target.files?.[0]?.name ?? "")} className="text-13 text-text-secondary file:mr-3 file:h-(--control-h-sm) file:rounded-sm file:border file:border-border-strong file:bg-surface-raised file:px-2 file:text-13 file:text-text-primary" />}
    </Field>
  );
}

function AdvancedForm({ declaredCountry, onSubmit }: { declaredCountry: string; onSubmit: (fields: Record<string, string>, docs: { kind: string; fileName: string }[]) => void }) {
  const [country, setCountry] = useState(declaredCountry);
  const [address, setAddress] = useState("");
  const [nationality, setNationality] = useState("");
  const [idType, setIdType] = useState("passport");
  const [idFile, setIdFile] = useState("");
  const [poaFile, setPoaFile] = useState("");
  const [liveness, setLiveness] = useState(false);
  const ok = address.trim() && nationality.trim() && idFile && poaFile && liveness;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Country of residence" hint="Must match your proof of address. Once approved, your tax residency is fixed to this country.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={country} onValueChange={setCountry} options={(["AE", "UK", "US", "DE", "FR", "SA", "OTHER"] as Jurisdiction[]).map((j) => ({ value: j, label: JURISDICTION_LABEL[j] }))} />}</Field>
        <Field label="Residential address">{({ id }) => <Input id={id} value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" />}</Field>
        <Field label="Nationality">{({ id }) => <Input id={id} value={nationality} onChange={(e) => setNationality(e.target.value)} />}</Field>
        <Field label="ID document type">{({ id }) => <Select id={id} value={idType} onValueChange={setIdType} options={[{ value: "passport", label: "Passport" }, { value: "national_id", label: "National ID card / Emirates ID" }, { value: "driving_licence", label: "Driving licence" }]} />}</Field>
        <FileField label="ID document" value={idFile} onChange={setIdFile} />
        <FileField label="Proof of address (under 3 months old)" value={poaFile} onChange={setPoaFile} />
        <div className="flex flex-col gap-1.5">
          <span className="text-13 font-medium">Liveness check</span>
          <Button size="sm" onClick={() => setLiveness(true)} disabled={liveness}>{liveness ? "Liveness recorded (simulated)" : "Start liveness check (simulated)"}</Button>
          <span className="text-12 text-text-muted">The camera is not used in this preview.</span>
        </div>
      </div>
      <div><Button variant="primary" disabled={!ok} onClick={() => onSubmit({ country, address, nationality, idType, liveness: "passed" }, [{ kind: idType, fileName: idFile }, { kind: "proof_of_address", fileName: poaFile }])}>Submit for review</Button></div>
    </div>
  );
}

function EnhancedForm({ residency, onSubmit }: { residency: string | null; onSubmit: (fields: Record<string, string>, docs: { kind: string; fileName: string }[]) => void }) {
  const [sof, setSof] = useState("employment");
  const [sow, setSow] = useState("");
  const [netWorth, setNetWorth] = useState("");
  const [sowFile, setSowFile] = useState("");
  const [usAccredited, setUsAccredited] = useState("net_worth");
  const [ukCategory, setUkCategory] = useState("high_net_worth");
  const [euClient, setEuClient] = useState("retail");
  const [q1, setQ1] = useState("");
  const [q2, setQ2] = useState("");
  const [aeProfessional, setAeProfessional] = useState("yes");
  const testPassed = q1 === "b" && q2 === "a";
  const ok = sow.trim().length > 10 && Number(netWorth) > 0 && sowFile && (residency !== "DE" && residency !== "FR" || euClient === "professional" || testPassed);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Main source of funds">{({ id }) => <Select id={id} value={sof} onValueChange={setSof} options={[{ value: "employment", label: "Employment income" }, { value: "business", label: "Business ownership or sale" }, { value: "investments", label: "Investment returns" }, { value: "inheritance", label: "Inheritance or gift" }]} />}</Field>
        <Field label="Approximate net worth (USD)" hint="Excluding your primary residence.">{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} inputMode="numeric" value={netWorth} onChange={(e) => setNetWorth(e.target.value.replace(/[^\d]/g, ""))} />}</Field>
        <Field label="How was your wealth built?" className="sm:col-span-2">{({ id }) => <Textarea id={id} rows={2} value={sow} onChange={(e) => setSow(e.target.value)} placeholder="e.g. Sale of a logistics business in 2021, plus salary as a director" />}</Field>
        <FileField label="Supporting document (bank statement, sale agreement)" value={sowFile} onChange={setSowFile} />
      </div>
      <fieldset className="flex flex-col gap-3 rounded-sm border border-border p-3">
        <legend className="px-1 text-13 font-medium">Investor classification ({residency ?? "set residency first"})</legend>
        {residency === "US" && <Field label="Accredited investor basis" hint="SEC Rule 501(a). The platform verifies this under Rule 506(c).">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={usAccredited} onValueChange={setUsAccredited} options={[{ value: "income", label: "Income above USD 200,000 (300,000 joint) for 2 years" }, { value: "net_worth", label: "Net worth above USD 1,000,000 excl. primary residence" }, { value: "professional_cert", label: "Series 7, 65 or 82 licence holder" }, { value: "not_accredited", label: "None of these" }]} />}</Field>}
        {residency === "UK" && <Field label="FCA investor category" hint="COBS 4.12A. Restricted investors limit these investments to 10% of net assets.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={ukCategory} onValueChange={setUkCategory} options={[{ value: "high_net_worth", label: "High net worth" }, { value: "sophisticated", label: "Self-certified sophisticated" }, { value: "restricted", label: "Restricted investor" }]} />}</Field>}
        {(residency === "DE" || residency === "FR") && (
          <>
            <Field label="Client type (MiFID II)">{({ id }) => <Select id={id} value={euClient} onValueChange={setEuClient} options={[{ value: "retail", label: "Retail client" }, { value: "professional", label: "Professional client (elective)" }]} />}</Field>
            {euClient !== "professional" && (
              <div className="flex flex-col gap-3">
                <p className="text-13 text-text-secondary">Entry knowledge test (ECSP Art. 21). Two questions.</p>
                <Field label="1. If a private company fails, what usually happens to shareholders?">{({ id }) => <Select id={id} value={q1} onValueChange={setQ1} placeholder="Choose an answer" options={[{ value: "a", label: "Their investment is protected by a deposit guarantee" }, { value: "b", label: "They can lose all of the money invested" }, { value: "c", label: "The platform repays them" }]} />}</Field>
                <Field label="2. Can you sell a private placement whenever you want?">{({ id }) => <Select id={id} value={q2} onValueChange={setQ2} placeholder="Choose an answer" options={[{ value: "a", label: "No, there may be no buyer for years" }, { value: "b", label: "Yes, at the last valuation" }]} />}</Field>
                {q1 && q2 && <p role="status" className={cn("text-13", testPassed ? "text-positive" : "text-negative")}>{testPassed ? "Test passed." : "Not passed. Review the risk warning and try again."}</p>}
              </div>
            )}
          </>
        )}
        {residency === "AE" && <Field label="Professional client declaration (DFSA / ADGM)" hint="Individuals: net assets of at least USD 1,000,000, excluding the primary residence.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={aeProfessional} onValueChange={setAeProfessional} options={[{ value: "yes", label: "I meet the professional client criteria" }, { value: "no", label: "I do not" }]} />}</Field>}
      </fieldset>
      <div>
        <Button variant="primary" disabled={!ok} onClick={() => onSubmit({ sourceOfFunds: sof, sourceOfWealth: sow, netWorthUsd: netWorth, usAccredited, ukCategory, euClient, aeProfessional, knowledgeTest: testPassed ? "passed" : "not_taken" }, [{ kind: "source_of_wealth", fileName: sowFile }])}>Submit for review</Button>
      </div>
    </div>
  );
}

export function VerificationPanel() {
  const { data: kyc, isLoading } = useKyc();
  const r = useRepositories();
  const invalidate = useInvalidateAccount();
  const toast = useToast();
  if (isLoading || !kyc) return <LoadingBlock rows={6} />;
  const submit = async (tier: KycTier, fields: Record<string, string>, documents: { kind: string; fileName: string }[]) => {
    try {
      await r.compliance.submitStep(tier, { fields, documents });
      await invalidate();
      toast({ title: "Submitted for review", description: "Typical review time is under one business day." });
    } catch (e) { toast({ title: "Could not submit", description: (e as Error).message }); }
  };
  const decide = async (tier: KycTier, approve: boolean) => { await r.compliance.simulateDecision(tier, approve); await invalidate(); };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2"><span className="text-14">Current level:</span><KycBadge level={kyc.level} /></div>
      <section aria-label="What each level unlocks" className="grid gap-3 md:grid-cols-3">
        {(["basic", "advanced", "enhanced"] as const).map((tier) => {
          const a = TIER_ACCESS[tier];
          const current = kyc.level === tier;
          return (
            <div key={tier} className={cn("flex flex-col gap-2 rounded-md border p-3", current ? "border-accent bg-accent-subtle" : "border-border bg-surface-raised")}>
              <div className="flex items-center justify-between gap-2"><span className="text-14 font-semibold">{a.label}</span>{current && <Badge tone="accent">Your level</Badge>}</div>
              <p className="text-13 text-text-secondary">{a.summary}</p>
              <ul className="flex flex-col gap-1 text-13">{a.features.map((f) => <li key={f} className="flex items-start gap-1.5"><Check className="mt-0.5 size-3.5 shrink-0 text-positive" strokeWidth={2} aria-hidden />{f}</li>)}</ul>
            </div>
          );
        })}
      </section>
      <ol className="flex flex-col gap-4">
        {TIERS.map((t, i) => {
          const step = kyc.steps[t.tier];
          const prevOk = i === 0 || kyc.steps[TIERS[i - 1]!.tier].status === "approved";
          const st = STATUS[step.status];
          return (
            <li key={t.tier}>
              <Card>
                <CardHeader title={<span className="flex items-center gap-2">{st.icon}{i + 1}. {t.title}</span>} description={t.unlocks} actions={<Badge tone={st.tone}>{st.label}</Badge>} />
                <CardBody className="flex flex-col gap-3">
                  <p className="text-13 text-text-secondary"><span className="text-text-muted">Requires: </span>{t.needs}</p>
                  {step.status === "approved" && step.decidedAt && <p className="text-13 text-text-secondary">Approved on {formatDate(step.decidedAt, { timeZone: "UTC" })}.</p>}
                  {step.status === "in_review" && (
                    <div className="flex flex-col gap-2 rounded-sm border border-dashed border-border-strong p-3">
                      <p className="text-13">Submitted {step.submittedAt ? formatDate(step.submittedAt, { timeZone: "UTC", style: "datetime" }) : ""}. {step.documents.length} document(s).</p>
                      <p className="text-12 text-text-muted">Preview only: stand in for the verification provider&apos;s decision.</p>
                      <div className="flex flex-wrap gap-2"><Button size="sm" variant="primary" onClick={() => decide(t.tier, true)}>Simulate approval</Button><Button size="sm" variant="destructive" onClick={() => decide(t.tier, false)}>Simulate rejection</Button></div>
                    </div>
                  )}
                  {step.status === "rejected" && <p role="alert" className="text-13 text-negative">{step.rejectionReason} Submit again below.</p>}
                  {(step.status === "not_started" || step.status === "rejected") && (
                    !prevOk ? <p className="text-13 text-text-muted">Complete the previous level first.</p> :
                    t.tier === "advanced" ? <AdvancedForm declaredCountry={kyc.tax.residency ?? "AE"} onSubmit={(f, d) => submit("advanced", f, d)} /> :
                    t.tier === "enhanced" ? <EnhancedForm residency={kyc.tax.residency} onSubmit={(f, d) => submit("enhanced", f, d)} /> : null
                  )}
                </CardBody>
              </Card>
            </li>
          );
        })}
      </ol>
      <p className="text-12 text-text-muted">Verification data is processed by a regulated identity provider in production. Thresholds and rule references need legal review before launch.</p>
    </div>
  );
}
