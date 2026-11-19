"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { Dialog as D } from "radix-ui";
import { useState } from "react";
import { ChecksList } from "@/components/domain/compliance";
import { SimulationBadge } from "@/components/domain/tags";
import { Num } from "@/components/domain/values";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { SheetContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingBlock } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { headlineOf } from "@/lib/assets/derive";
import { useInvalidateAccount, usePositions } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { formatDate } from "@/lib/format";
import { fromMajor, toMajor } from "@/lib/money/money";
import { cn } from "@/lib/utils/cn";
import type { Asset, Order, OrderRequest, OrderSide, OrderType } from "@/types";

/**
 * Order ticket (owner request: buy/sell). Execution goes through the brokerage gateway, which is
 * simulated in the MVP (D25). Compliance checks run on every change; a blocked check disables submit.
 */
export function OrderTicket({ asset, side: initialSide, open, onOpenChange, initialQuantity }: { asset: Asset; side: OrderSide; open: boolean; onOpenChange: (v: boolean) => void; initialQuantity?: string }) {
  const r = useRepositories();
  const toast = useToast();
  const invalidate = useInvalidateAccount();
  const { data: positions } = usePositions();
  const isPrivate = asset.class === "private_company" || asset.class === "real_estate";
  const [side, setSide] = useState<OrderSide>(isPrivate ? "buy" : initialSide);
  const [qty, setQty] = useState(initialQuantity ?? (isPrivate ? "25000" : "10"));
  const [type, setType] = useState<OrderType>("market");
  const last = headlineOf(asset).price.value;
  const [limit, setLimit] = useState(String(toMajor(last)));
  const [ack, setAck] = useState(false);
  const [done, setDone] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const held = positions?.find((p) => p.assetId === asset.id);
  const qtyOk = /^\d+(\.\d+)?$/.test(qty) && Number(qty) > 0;
  const req: OrderRequest = { assetId: asset.id, side, type, quantity: { value: qty }, ...(type === "limit" && Number(limit) > 0 ? { limitPrice: fromMajor(Number(limit), asset.currency) } : {}) };
  const { data: quote, isFetching } = useQuery({ queryKey: ["quote", JSON.stringify(req)], queryFn: () => r.trading.quote(req), enabled: open && qtyOk && !done, staleTime: 0, gcTime: 0 });

  const verb = isPrivate ? "subscription" : side === "buy" ? "buy" : "sell";
  return (
    <D.Root open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) { setDone(null); setAck(false); setError(null); } }}>
      <SheetContent title={isPrivate ? `Request subscription: ${asset.name}` : `Simulate ${side}: ${asset.name}`} description="Orders run as simulations through the brokerage gateway. No real money moves.">
        <SimulationBadge />
        {done ? (
          <div role="status" className="flex flex-col gap-3">
            <p className="flex items-center gap-2 text-16 font-medium text-text-primary"><CheckCircle2 className="size-5 text-positive" strokeWidth={1.5} aria-hidden />{done.status === "subscription_pending" ? "Subscription request recorded" : "Simulated order filled"}</p>
            <p className="text-13 text-text-secondary">{done.status === "subscription_pending" ? "The issuer reviews subscription requests before closing. You will be asked to sign the subscription agreement." : `Settlement ${done.quote.settlementCycle}, on ${formatDate(done.quote.settlementDate, { timeZone: "UTC" })}. Your portfolio and the activity log are updated.`}</p>
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {!isPrivate && (
              <div role="group" aria-label="Side" className="grid grid-cols-2 rounded-sm border border-border-strong p-0.5">
                {(["buy", "sell"] as const).map((s) => (
                  <button key={s} type="button" aria-pressed={side === s} onClick={() => setSide(s)} className={cn("h-8 rounded-[4px] text-13", side === s ? "bg-accent-subtle font-medium text-text-primary" : "text-text-secondary hover:text-text-primary")}>
                    Simulate {s}
                  </button>
                ))}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={isPrivate ? `Amount (${asset.currency})` : "Quantity (units)"} {...(!qtyOk ? { error: "Enter a positive number." } : {})} {...(held && side === "sell" ? { hint: `You hold ${held.quantity.value}.` } : {})}>
                {({ id, describedBy, invalid }) => <Input id={id} aria-describedby={describedBy} aria-invalid={invalid} inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value.trim())} />}
              </Field>
              {!isPrivate && (
                <Field label="Order type">{({ id }) => <Select id={id} value={type} onValueChange={(v) => setType(v as OrderType)} options={[{ value: "market", label: "Market" }, { value: "limit", label: "Limit" }]} />}</Field>
              )}
              {!isPrivate && type === "limit" && (
                <Field label={`Limit price (${asset.currency})`} hint="In the simulation, limit orders fill at the limit price.">{({ id, describedBy }) => <Input id={id} aria-describedby={describedBy} inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} />}</Field>
              )}
            </div>
            {!isPrivate && <p className="text-12 text-text-muted">Last price <Num value={{ kind: "money", value: last }} /> (sample data, not live).</p>}

            {!qtyOk ? null : !quote || isFetching ? <LoadingBlock rows={4} /> : (
              <>
                <section aria-label="Costs" className="rounded-sm border border-border">
                  <table className="w-full text-13">
                    <caption className="sr-only">Estimated costs</caption>
                    <tbody>
                      {quote.lines.map((l) => (
                        <tr key={l.label} className="border-b border-border last:border-b-0">
                          <th scope="row" className="px-3 py-2 text-left font-normal text-text-secondary">{l.label}{l.note && <span className="block text-12 text-text-muted">{l.note}</span>}</th>
                          <td className="px-3 py-2 text-right tabular"><Num value={{ kind: "money", value: l.amount }} /></td>
                        </tr>
                      ))}
                      <tr className="bg-surface">
                        <th scope="row" className="px-3 py-2 text-left font-medium">{side === "buy" ? "Total debit" : "Net credit"} (base currency)</th>
                        <td className="px-3 py-2 text-right font-medium tabular"><Num value={{ kind: "money", value: { ...quote.netCashBase, minor: Math.abs(quote.netCashBase.minor) } }} /></td>
                      </tr>
                    </tbody>
                  </table>
                  <p className="border-t border-border px-3 py-2 text-12 text-text-muted">Settlement: {quote.settlementCycle}{quote.kind === "order" ? `, ${formatDate(quote.settlementDate, { timeZone: "UTC" })}` : ""}. Taxes on gains are not withheld; see the tax estimate on the asset page.</p>
                </section>
                <section aria-label="Compliance checks" className="flex flex-col gap-2">
                  <h3 className="text-13 font-medium">Pre-{verb} checks</h3>
                  <ChecksList checks={quote.checks} compact />
                </section>
                <Checkbox checked={ack} onCheckedChange={setAck} label="I have read the costs, checks and risks. I understand this is a simulation." />
                {error && <p role="alert" className="text-13 text-negative">{error}</p>}
                <Button
                  variant="primary"
                  disabled={!quote.allowed || !ack}
                  onClick={async () => {
                    try {
                      const o = await r.trading.place(req, { acknowledgedRisks: ack });
                      setDone(o);
                      await invalidate();
                      toast({ title: o.status === "subscription_pending" ? "Subscription request recorded" : "Simulated order filled", description: "No real money moved." });
                    } catch (e) {
                      setError((e as Error).message);
                    }
                  }}
                >
                  {isPrivate ? "Request subscription (simulated)" : `Authorize simulated ${side}`}
                </Button>
                {!quote.allowed && <p className="text-12 text-text-muted">Resolve the blocked checks above to continue.</p>}
              </>
            )}
          </div>
        )}
      </SheetContent>
    </D.Root>
  );
}
