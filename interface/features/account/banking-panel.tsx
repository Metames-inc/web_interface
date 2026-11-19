"use client";

import { Landmark, Trash2 } from "lucide-react";
import { useState } from "react";
import { AsOf } from "@/components/domain/provenance";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingBlock } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { validateAbaRouting, validateIban } from "@/lib/banking/validate";
import { useApprovedBanks, useBankAccounts, useInvalidateAccount } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";

const CURRENCY: Record<string, string> = { AE: "AED", GB: "GBP", DE: "EUR", FR: "EUR", US: "USD" };

function VerifyForm({ id, onDone }: { id: string; onDone: () => void }) {
  const r = useRepositories();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2 rounded-sm border border-dashed border-border-strong p-3">
      <p className="text-13">We sent two small deposits to this account. Enter the amounts to confirm you own it. <span className="text-text-muted">(Preview: 0.32 and 0.45.)</span></p>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="First amount">{({ id: fid }) => <Input id={fid} className="w-28" inputMode="decimal" value={a} onChange={(e) => setA(e.target.value)} />}</Field>
        <Field label="Second amount">{({ id: fid }) => <Input id={fid} className="w-28" inputMode="decimal" value={b} onChange={(e) => setB(e.target.value)} />}</Field>
        <Button onClick={async () => { try { await r.banking.verifyAccount(id, [Number(a), Number(b)]); onDone(); } catch (e) { setErr((e as Error).message); } }}>Verify</Button>
      </div>
      {err && <p role="alert" className="text-13 text-negative">{err}</p>}
    </div>
  );
}

export function BankingPanel() {
  const { data: accounts, isLoading } = useBankAccounts();
  const { data: banks } = useApprovedBanks();
  const r = useRepositories();
  const invalidate = useInvalidateAccount();
  const toast = useToast();
  const [bank, setBank] = useState<string | undefined>(undefined);
  const [holder, setHolder] = useState("Demo User");
  const [iban, setIban] = useState("");
  const [routing, setRouting] = useState("");
  const [acct, setAcct] = useState("");
  const [error, setError] = useState<string | null>(null);
  const selected = banks?.find((b) => b.name === bank);
  const isUs = selected?.country === "US";
  const ibanCheck = iban ? validateIban(iban) : null;
  const routingOk = routing ? validateAbaRouting(routing) : null;
  if (isLoading || !accounts || !banks) return <LoadingBlock rows={6} />;
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Payout accounts" description="Withdrawals go only to verified accounts in your own name at banks on the approved list." />
        <CardBody>
          {accounts.length === 0 ? <p className="text-13 text-text-muted">No accounts yet.</p> : (
            <ul className="flex flex-col divide-y divide-border">
              {accounts.map((a) => (
                <li key={a.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-14"><Landmark className="size-4 text-text-secondary" strokeWidth={1.5} aria-hidden />{a.bankName} <span className="font-mono text-13 text-text-secondary">{a.numberMasked}</span> <Badge>{a.currency}</Badge></span>
                    <span className="flex items-center gap-2"><Badge tone={a.status === "verified" ? "positive" : "warning"}>{a.status === "verified" ? "Verified" : "Awaiting verification"}</Badge><IconButton size="sm" label={`Remove ${a.bankName} ${a.numberMasked}`} icon={<Trash2 strokeWidth={1.5} />} onClick={async () => { await r.banking.removeAccount(a.id); await invalidate(); }} /></span>
                  </div>
                  <span className="text-12 text-text-muted">{a.holderName} · regulated by {a.regulator} · added <AsOf asOf={a.addedAt} /></span>
                  {a.status === "pending_verification" && <VerifyForm id={a.id} onDone={async () => { await invalidate(); toast({ title: "Account verified" }); }} />}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Add a bank account" description="Full account numbers are checked in your browser and never stored; only the last four digits are kept." />
        <CardBody className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Bank" hint="Only regulated banks on the approved list can receive payouts.">{({ id, describedBy }) => <Select id={id} aria-describedby={describedBy} value={bank} onValueChange={setBank} placeholder="Choose a bank" options={banks.map((b) => ({ value: b.name, label: `${b.name} (${b.country})` }))} />}</Field>
            <Field label="Account holder name" hint="Must match your verified name.">{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} value={holder} onChange={(e) => setHolder(e.target.value)} autoComplete="name" />}</Field>
            {selected && !isUs && (
              <Field label="IBAN" {...(ibanCheck && !ibanCheck.ok && ibanCheck.reason ? { error: ibanCheck.reason } : {})} hint="Example format: GB82 WEST 1234 5698 7654 32">
                {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} value={iban} onChange={(e) => setIban(e.target.value)} autoComplete="off" />}
              </Field>
            )}
            {selected && isUs && (
              <>
                <Field label="Routing number (ABA)" {...(routingOk === false ? { error: "This routing number fails the checksum." } : {})}>{({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} inputMode="numeric" value={routing} onChange={(e) => setRouting(e.target.value.replace(/\D/g, ""))} />}</Field>
                <Field label="Account number">{({ id }) => <Input id={id} inputMode="numeric" value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, ""))} autoComplete="off" />}</Field>
              </>
            )}
          </div>
          {selected && <p className="text-12 text-text-muted">Regulator: {selected.regulator}. Account currency: {CURRENCY[selected.country]}.</p>}
          {error && <p role="alert" className="text-13 text-negative">{error}</p>}
          <div>
            <Button variant="primary" disabled={!selected || (!isUs && !ibanCheck?.ok) || (isUs && (!routingOk || acct.length < 4))} onClick={async () => {
              try {
                await r.banking.addAccount({ holderName: holder, bankName: selected!.name, country: selected!.country, currency: CURRENCY[selected!.country] ?? "USD", scheme: isUs ? "us_ach" : "iban", number: isUs ? `${routing}:${acct}` : iban });
                setIban(""); setRouting(""); setAcct(""); setError(null);
                await invalidate();
                toast({ title: "Account added", description: "Confirm the two small deposits to verify it." });
              } catch (e) { setError((e as Error).message); }
            }}>Add account</Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
