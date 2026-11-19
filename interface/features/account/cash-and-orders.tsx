"use client";

import { Banknote } from "lucide-react";
import { useState } from "react";
import { AsOf } from "@/components/domain/provenance";
import { SimulationBadge } from "@/components/domain/tags";
import { Num } from "@/components/domain/values";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LoadingBlock } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/states";
import { useBalance, useOrders, useWithdrawals } from "@/lib/data/hooks";
import { formatDate } from "@/lib/format";
import { AppLink } from "@/lib/nav";
import { WithdrawDialog } from "./withdraw-dialog";

export function CashCard() {
  const { data: b } = useBalance();
  const { data: wds } = useWithdrawals();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <CardHeader title="Cash and payouts" description="Dividends and net sale proceeds can be paid out to a verified bank account." actions={<Button variant="primary" size="sm" onClick={() => setOpen(true)}><Banknote strokeWidth={1.5} aria-hidden />Withdraw</Button>} />
      <CardBody className="flex flex-col gap-4">
        {!b ? <LoadingBlock rows={3} /> : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1"><span className="text-12 text-text-secondary">Available cash</span><Num value={{ kind: "money", value: b.available }} className="text-20 font-semibold" /></div>
              <div className="flex flex-col gap-1"><span className="text-12 text-text-secondary">Pending distributions</span><Num value={{ kind: "money", value: b.pendingDistributions }} className="text-20 font-semibold" /></div>
            </div>
            <ul className="flex flex-col gap-1.5 text-13">
              {b.items.map((i) => (
                <li key={i.label} className="flex flex-wrap justify-between gap-2"><span className="text-text-secondary">{i.label} · pays {formatDate(i.payDate, { timeZone: "UTC" })}</span><span className="tabular"><Num value={{ kind: "money", value: i.amount }} /> <span className="text-12 text-text-muted">after <Num value={{ kind: "money", value: i.withheldAtSource }} /> withheld</span></span></li>
              ))}
            </ul>
          </>
        )}
        {wds && wds.length > 0 && (
          <div className="flex flex-col gap-1.5 border-t border-border pt-3 text-13">
            <span className="text-12 font-medium tracking-wide text-text-muted uppercase">Recent withdrawals</span>
            {wds.slice(0, 3).map((w) => <span key={w.id} className="flex flex-wrap justify-between gap-2"><span><Num value={{ kind: "money", value: w.breakdown.net }} /> net · <AsOf asOf={w.createdAt} /></span><Badge tone="warning">{w.status}</Badge></span>)}
          </div>
        )}
      </CardBody>
      <WithdrawDialog open={open} onOpenChange={setOpen} />
    </Card>
  );
}

export function OrdersCard() {
  const { data: orders } = useOrders();
  return (
    <Card>
      <CardHeader title="Orders and subscriptions" actions={<SimulationBadge compact />} />
      <CardBody>
        {!orders ? <LoadingBlock rows={3} /> : orders.length === 0 ? <EmptyState title="No orders yet" body="Use Simulate buy on any asset page." /> : (
          <ul className="flex flex-col divide-y divide-border">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-13 first:pt-0 last:pb-0">
                <span className="flex flex-col">
                  <AppLink href={`/assets/${o.request.assetId}`} className="text-text-primary hover:underline">{o.quote.kind === "subscription" ? "Subscription" : o.request.side === "buy" ? "Buy" : "Sell"} · {o.request.quantity.value} {o.quote.kind === "subscription" ? "(amount)" : "units"}</AppLink>
                  <span className="text-12 text-text-muted"><AsOf asOf={o.createdAt} /> · settles {o.quote.settlementCycle}</span>
                </span>
                <span className="flex items-center gap-2"><Num value={{ kind: "money", value: { ...o.quote.netCashBase, minor: Math.abs(o.quote.netCashBase.minor) } }} /><Badge tone={o.status === "subscription_pending" ? "warning" : "info"}>{o.status.replace("_", " ")}</Badge></span>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
