"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Num } from "@/components/domain/values";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DialogContent, DialogRoot } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { LoadingBlock } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useBilling, useInvalidateAccount, usePlans } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { formatDate, formatPct } from "@/lib/format";
import { cn } from "@/lib/utils/cn";
import { JURISDICTION_LABEL, type Plan } from "@/types";

function Meter({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const pct = limit ? Math.min(1, used / limit) : 0;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-13"><span className="text-text-secondary">{label}</span><span className="tabular">{used}{limit === null ? " (unlimited)" : ` of ${limit}`}</span></div>
      <div className="h-1.5 rounded-full bg-surface-hover" aria-hidden><div className="h-full rounded-full bg-accent" style={{ width: `${limit === null ? 0 : pct * 100}%` }} /></div>
    </div>
  );
}

export function BillingPanel() {
  const { data: b, isLoading } = useBilling();
  const { data: plans } = usePlans();
  const r = useRepositories();
  const invalidate = useInvalidateAccount();
  const toast = useToast();
  const [confirm, setConfirm] = useState<Plan | null>(null);
  const [vat, setVat] = useState("");
  if (isLoading || !b || !plans) return <LoadingBlock rows={6} />;
  const current = plans.find((p) => p.id === b.plan)!;
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader title="Plan and usage" description={`Current plan: ${current.name}`} />
        <CardBody className="grid gap-4 sm:grid-cols-3">
          <Meter label="Assistant questions this month" used={b.usage.assistantQueries} limit={current.limits.assistantQueries} />
          <Meter label="Seats" used={b.usage.seats} limit={current.limits.seats} />
          <Meter label="Private listings" used={b.usage.listings} limit={current.limits.listings} />
        </CardBody>
      </Card>
      <ul className="grid gap-3 md:grid-cols-3">
        {plans.map((p) => (
          <li key={p.id}>
            <Card className={cn("h-full", p.id === b.plan && "border-accent")}>
              <CardHeader title={p.name} headingLevel="h3" actions={p.id === b.plan ? <Badge tone="accent">Current</Badge> : null} />
              <CardBody className="flex h-full flex-col gap-3">
                <p><Num value={{ kind: "money", value: p.priceMonthly }} className="text-20 font-semibold" /> <span className="text-13 text-text-muted">per month, excl. VAT</span></p>
                <ul className="flex flex-col gap-1.5 text-13">{p.features.map((f) => <li key={f} className="flex items-start gap-1.5"><Check className="mt-0.5 size-3.5 shrink-0 text-positive" strokeWidth={2} aria-hidden />{f}</li>)}</ul>
                {p.id !== b.plan && <Button className="mt-auto" onClick={() => setConfirm(p)}>Switch to {p.name}</Button>}
              </CardBody>
            </Card>
          </li>
        ))}
      </ul>
      <Card>
        <CardHeader title="Billing details" />
        <CardBody className="flex flex-col gap-4">
          <dl className="grid grid-cols-[minmax(0,10rem)_1fr] gap-x-4 gap-y-2 text-13">
            <dt className="text-text-muted">Payment method</dt><dd>{b.paymentMethod ? `${b.paymentMethod.brand} ending ${b.paymentMethod.last4}, expires ${b.paymentMethod.expires}` : "None"} <span className="block text-12 text-text-muted">Managed by the payments provider. Card details are never entered or stored in AssetsAI.</span></dd>
            <dt className="text-text-muted">Billing country</dt><dd>{JURISDICTION_LABEL[b.billingCountry]}</dd>
            <dt className="text-text-muted">VAT ID</dt><dd>{b.vatId ?? "Not provided"}</dd>
          </dl>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Business VAT ID (optional)" hint="EU and UK businesses with a valid VAT ID are invoiced under the reverse charge.">{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} className="w-64" value={vat} onChange={(e) => setVat(e.target.value)} placeholder="e.g. DE123456789" />}</Field>
            <Button disabled={!/^[A-Z]{2}[A-Z0-9]{6,14}$/.test(vat.replace(/\s/g, "").toUpperCase())} onClick={async () => { await r.billing.setVatId(vat.replace(/\s/g, "").toUpperCase()); setVat(""); await invalidate(); toast({ title: "VAT ID saved" }); }}>Save</Button>
          </div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Invoices" />
        <CardBody>
          <div className="relative overflow-x-auto" role="region" aria-label="Invoices" tabIndex={0}>
            <table className="w-full min-w-[32rem] text-13">
              <caption className="sr-only">Invoices</caption>
              <thead><tr className="border-b border-border text-12 text-text-secondary"><th scope="col" className="py-2 text-left font-medium">Invoice</th><th scope="col" className="py-2 text-left font-medium">Period</th><th scope="col" className="py-2 text-right font-medium">Net</th><th scope="col" className="py-2 text-right font-medium">VAT</th><th scope="col" className="py-2 text-right font-medium">Total</th><th scope="col" className="py-2 text-right font-medium">Status</th></tr></thead>
              <tbody>
                {b.invoices.map((i) => (
                  <tr key={i.id} className="border-b border-border last:border-b-0">
                    <td className="py-2 font-mono text-12">{i.id}</td>
                    <td className="py-2">{i.period} <span className="text-text-muted">· {formatDate(i.issuedAt, { timeZone: "UTC" })}</span></td>
                    <td className="py-2 text-right tabular"><Num value={{ kind: "money", value: i.net }} /></td>
                    <td className="py-2 text-right tabular"><Num value={{ kind: "money", value: i.vat }} /> <span className="text-text-muted">({formatPct(i.vatRate, { digits: 0 })})</span></td>
                    <td className="py-2 text-right tabular"><Num value={{ kind: "money", value: i.total }} /></td>
                    <td className="py-2 text-right"><Badge tone={i.status === "paid" ? "positive" : "warning"}>{i.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
      <DialogRoot open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        {confirm && (
          <DialogContent title={`Switch to ${confirm.name}?`} description="The change applies from the next billing period. Billing is simulated in this preview." footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button><Button variant="primary" onClick={async () => { await r.billing.changePlan(confirm.id); setConfirm(null); await invalidate(); toast({ title: `Plan changed to ${confirm.name}` }); }}>Switch plan</Button></>} />
        )}
      </DialogRoot>
    </div>
  );
}
