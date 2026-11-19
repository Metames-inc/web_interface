"use client";

import { Lock } from "lucide-react";
import { KycBadge } from "@/components/domain/compliance";
import { AssetClassTag } from "@/components/domain/tags";
import { Num } from "@/components/domain/values";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { tierAtLeast } from "@/lib/compliance/rules";
import { useKyc, usePassport } from "@/lib/data/hooks";
import { formatDate } from "@/lib/format";
import { AppLink } from "@/lib/nav";
import { JURISDICTION_LABEL, type AssetSummary } from "@/types";

const LISTING = { exchange: "Exchange", platform_private: "Private placement", user_listed: "Member listing", otc: "OTC" } as const;
const d = (s?: string) => (s ? formatDate(s, { timeZone: "UTC", style: "month" }) : "Not disclosed");

/** Explore card view: the asset passport at a glance (owner request). */
export function PassportCard({ a }: { a: AssetSummary }) {
  const { data: p } = usePassport(a.id);
  const { data: kyc } = useKyc();
  if (!p || !kyc) return <Skeleton className="h-56 w-full" />;
  const eligibleTier = tierAtLeast(kyc.level, p.eligibility.kycTier);
  const inJurisdiction = !!kyc.tax.residency && p.eligibility.jurisdictions.includes(kyc.tax.residency);
  const verified = p.documents.filter((x) => x.status === "verified").length;
  return (
    <article className="flex h-full flex-col gap-3 rounded-md border border-border bg-surface-raised p-4">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <AppLink href={`/assets/${a.id}`} className="block truncate text-14 font-medium text-text-primary hover:underline">{a.name}</AppLink>
          <span className="font-mono text-12 text-text-muted">{a.identifier.value}</span>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1"><AssetClassTag assetClass={a.class} /><Badge>{LISTING[p.listingType]}</Badge></div>
      </header>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-13">
        <dt className="text-text-muted">Owner</dt><dd className="truncate">{p.owner.display}</dd>
        <dt className="text-text-muted">Structure</dt><dd className="line-clamp-2">{p.legalStructure}</dd>
        <dt className="text-text-muted">Acquired</dt><dd>{d(p.acquiredAt)}</dd>
        <dt className="text-text-muted">Listed</dt><dd>{d(p.listedAt)}</dd>
        <dt className="text-text-muted">Value</dt><dd><Num value={{ kind: "money", value: a.headline.value, compact: true }} /></dd>
        {p.minInvestment && <><dt className="text-text-muted">Minimum</dt><dd><Num value={{ kind: "money", value: p.minInvestment }} /></dd></>}
        <dt className="text-text-muted">Documents</dt><dd>{verified} of {p.documents.length} verified</dd>
      </dl>
      <footer className="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-3 text-12">
        <KycBadge level={p.eligibility.kycTier} />
        {eligibleTier && inJurisdiction ? (
          <Badge tone="positive">Available to you</Badge>
        ) : (
          <span className="inline-flex items-center gap-1 text-text-secondary"><Lock className="size-3.5" strokeWidth={1.5} aria-hidden />{!inJurisdiction ? `Not offered in ${kyc.tax.residency ? JURISDICTION_LABEL[kyc.tax.residency] : "your country"}` : "Verification needed"}</span>
        )}
      </footer>
    </article>
  );
}
