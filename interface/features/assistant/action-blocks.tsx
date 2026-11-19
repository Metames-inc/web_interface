"use client";

import { ArrowUpRight, Banknote, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { ChecksList, KycBadge } from "@/components/domain/compliance";
import { SimulationBadge } from "@/components/domain/tags";
import { Num } from "@/components/domain/values";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WithdrawDialog } from "@/features/account/withdraw-dialog";
import { TaxEstimateCard } from "@/features/tax/tax-estimate-card";
import { OrderTicket } from "@/features/trading/order-ticket";
import { TIER_ACCESS } from "@/lib/compliance/tiers";
import { useAsset, useKyc } from "@/lib/data/hooks";
import { toMajor } from "@/lib/money/money";
import { AppLink } from "@/lib/nav";
import type { AIBlock } from "@/types";

/** Assistant action drafts (D36): the assistant prepares; confirmation always happens in the regular UI. */
export function OrderDraftBlock({ block }: { block: Extract<AIBlock, { type: "order_draft" }> }) {
  const { data: asset } = useAsset(block.request.assetId);
  const [open, setOpen] = useState(false);
  const q = block.quote;
  if (!asset) return <Skeleton className="h-32 w-full" />;
  return (
    <article className="flex flex-col gap-3 rounded-md border border-dashed border-simulation bg-surface-raised p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-14 font-medium">{q.kind === "subscription" ? "Subscription request" : `${block.request.side === "buy" ? "Buy" : "Sell"} order`} · {asset.name}</span>
        <SimulationBadge />
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-13">
        <dt className="text-text-muted">{q.kind === "subscription" ? "Amount" : "Quantity"}</dt><dd className="tabular"><Num value={{ kind: "quantity", value: block.request.quantity }} /></dd>
        <dt className="text-text-muted">Price</dt><dd><Num value={{ kind: "money", value: q.price }} /> (market, sample)</dd>
        <dt className="text-text-muted">{block.request.side === "buy" ? "Total debit" : "Net credit"}</dt><dd><Num value={{ kind: "money", value: { ...q.netCashBase, minor: Math.abs(q.netCashBase.minor) } }} /></dd>
        <dt className="text-text-muted">Settlement</dt><dd>{q.settlementCycle}</dd>
      </dl>
      <ChecksList checks={q.checks} compact />
      <div><Button variant="primary" onClick={() => setOpen(true)}><ArrowUpRight strokeWidth={1.5} aria-hidden />Review and confirm</Button></div>
      {open && <OrderTicket asset={asset} side={block.request.side} initialQuantity={block.request.quantity.value} open={open} onOpenChange={setOpen} />}
    </article>
  );
}

export function PayoutDraftBlock({ block }: { block: Extract<AIBlock, { type: "payout_draft" }> }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="flex flex-col gap-3 rounded-md border border-dashed border-simulation bg-surface-raised p-3">
      <div className="flex items-center justify-between gap-2"><span className="text-14 font-medium">Payout to your bank</span><SimulationBadge /></div>
      <p className="text-13">Amount: <Num value={{ kind: "money", value: block.amount }} /></p>
      <div><Button variant="primary" onClick={() => setOpen(true)}><Banknote strokeWidth={1.5} aria-hidden />Review and confirm</Button></div>
      <WithdrawDialog open={open} onOpenChange={setOpen} initialAmount={String(toMajor(block.amount))} />
    </article>
  );
}

export function TaxBlock({ block }: { block: Extract<AIBlock, { type: "tax_estimate" }> }) {
  const { data: asset } = useAsset(block.assetId);
  if (!asset) return <Skeleton className="h-40 w-full" />;
  return <TaxEstimateCard asset={asset} defaultGain={block.amount} />;
}

export function EligibilityBlock({ block }: { block: Extract<AIBlock, { type: "eligibility" }> }) {
  return (
    <article className="flex flex-col gap-3 rounded-md border border-border bg-surface-raised p-3">
      <div className="flex flex-wrap items-center gap-2"><span className="text-14 font-medium">Eligibility checks</span><KycBadge level={block.result.requiredTier} /><span className="text-12 text-text-muted">required</span></div>
      <ChecksList checks={block.result.checks} />
      <AppLink href={`/assets/${block.assetId}`} className="text-13 text-accent-text underline">Open the asset</AppLink>
    </article>
  );
}

export function KycStatusBlock() {
  const { data: kyc } = useKyc();
  if (!kyc) return <Skeleton className="h-24 w-full" />;
  return (
    <article className="flex flex-col gap-3 rounded-md border border-border bg-surface-raised p-3">
      <div className="flex items-center gap-2"><ShieldCheck className="size-4 text-text-secondary" strokeWidth={1.5} aria-hidden /><span className="text-14 font-medium">Your verification</span><KycBadge level={kyc.level} /></div>
      <ul className="grid gap-2 text-13 sm:grid-cols-3">
        {(["basic", "advanced", "enhanced"] as const).map((t) => (
          <li key={t} className={kyc.level === t ? "rounded-sm border border-accent bg-accent-subtle p-2" : "rounded-sm border border-border p-2"}>
            <span className="font-medium">{TIER_ACCESS[t].label}</span>
            <span className="block text-text-secondary">{TIER_ACCESS[t].summary}</span>
          </li>
        ))}
      </ul>
      <div><Button asChild><AppLink href="/settings/verification">Open verification</AppLink></Button></div>
    </article>
  );
}
