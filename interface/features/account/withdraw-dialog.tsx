"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChecksList } from "@/components/domain/compliance";
import { SimulationBadge } from "@/components/domain/tags";
import { Num } from "@/components/domain/values";
import { Button } from "@/components/ui/button";
import { DialogContent, DialogRoot } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { LoadingBlock } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useBalance, useBankAccounts, useInvalidateAccount } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { fromMajor } from "@/lib/money/money";
import { AppLink } from "@/lib/nav";
import { ccy } from "@/types";

/** Withdraw cash (dividends, net proceeds) to a verified account at an approved bank. Simulated. */
export function WithdrawDialog({ open, onOpenChange, initialAmount }: { open: boolean; onOpenChange: (v: boolean) => void; initialAmount?: string }) {
  const r = useRepositories();
  const toast = useToast();
  const invalidate = useInvalidateAccount();
  const { data: balance } = useBalance();
  const { data: accounts } = useBankAccounts();
  const verified = (accounts ?? []).filter((a) => a.status === "verified");
  const [accountId, setAccountId] = useState<string | undefined>(undefined);
  const [amount, setAmount] = useState(initialAmount ?? "1000");
  const [error, setError] = useState<string | null>(null);
  const acct = accountId ?? verified[0]?.id;
  const amt = Number(amount);
  const valid = amt > 0 && !!acct;
  const usd = ccy("USD");
  const { data: preview, isFetching } = useQuery({ queryKey: ["withdraw-preview", acct, amount], queryFn: () => r.banking.previewWithdrawal(fromMajor(amt, usd), acct!), enabled: open && valid });
  const { data: elig } = useQuery({ queryKey: ["withdraw-elig", open], queryFn: () => r.compliance.check({ action: "withdraw" }), enabled: open, staleTime: 0 });

  return (
    <DialogRoot open={open} onOpenChange={(v) => { onOpenChange(v); setError(null); }}>
      <DialogContent title="Withdraw to bank account" description="Pays out available cash to a verified account at an approved bank. Simulated: no money moves.">
        <SimulationBadge />
        {!balance || !accounts ? <LoadingBlock rows={4} /> : verified.length === 0 ? (
          <p className="text-13 text-text-secondary">Add and verify a bank account first in <AppLink href="/settings/banking" className="text-accent-text underline">Settings, Bank accounts</AppLink>.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-13 text-text-secondary">Available: <Num value={{ kind: "money", value: balance.available }} className="text-text-primary" /></p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Amount (USD)">{({ id }) => <Input id={id} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />}</Field>
              <Field label="To account">{({ id }) => <Select id={id} value={acct} onValueChange={setAccountId} options={verified.map((a) => ({ value: a.id, label: `${a.bankName} ${a.numberMasked} (${a.currency})` }))} />}</Field>
            </div>
            {elig && !elig.allowed && <ChecksList checks={elig.checks.filter((c) => c.severity !== "pass")} />}
            {valid && (!preview || isFetching ? <LoadingBlock rows={3} /> : (
              <table className="w-full text-13">
                <caption className="sr-only">Payout breakdown</caption>
                <tbody>
                  <tr className="border-b border-border"><th scope="row" className="py-1.5 text-left font-normal text-text-secondary">Gross amount</th><td className="py-1.5 text-right tabular"><Num value={{ kind: "money", value: preview.gross }} /></td></tr>
                  {preview.lines.map((l) => (
                    <tr key={l.label} className="border-b border-border"><th scope="row" className="py-1.5 text-left font-normal text-text-secondary">{l.label}{l.note && <span className="block text-12 text-text-muted">{l.note}</span>}</th><td className="py-1.5 text-right tabular">−<Num value={{ kind: "money", value: l.amount }} /></td></tr>
                  ))}
                  <tr><th scope="row" className="py-1.5 text-left font-medium">You receive</th><td className="py-1.5 text-right font-medium tabular"><Num value={{ kind: "money", value: preview.net }} /></td></tr>
                </tbody>
              </table>
            ))}
            <p className="text-12 text-text-muted">Dividends already had tax withheld at source where applicable. Income tax on gains is not withheld by the platform; report it in your tax return.</p>
            {error && <p role="alert" className="text-13 text-negative">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button variant="primary" disabled={!valid || (elig && !elig.allowed)} onClick={async () => {
                try {
                  await r.banking.withdraw(fromMajor(amt, usd), acct!);
                  await invalidate();
                  toast({ title: "Simulated withdrawal requested", description: "Typically arrives in 1–2 business days. No real money moved." });
                  onOpenChange(false);
                } catch (e) { setError((e as Error).message); }
              }}>Withdraw (simulated)</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </DialogRoot>
  );
}
