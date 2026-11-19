"use client";

import { CheckCircle2, CircleAlert, OctagonX, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AppLink } from "@/lib/nav";
import { cn } from "@/lib/utils/cn";
import type { ComplianceCheck, KycLevel } from "@/types";

const ICON = {
  pass: <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-positive" strokeWidth={1.5} aria-hidden />,
  warn: <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" strokeWidth={1.5} aria-hidden />,
  block: <OctagonX className="mt-0.5 size-4 shrink-0 text-negative" strokeWidth={1.5} aria-hidden />,
};
const WORD = { pass: "Pass", warn: "Check", block: "Blocked" } as const;
const TONE = { pass: "positive", warn: "warning", block: "negative" } as const;

/** Compliance results: severity in words and icon shape, the rule reference, and where to fix it. */
export function ChecksList({ checks, compact = false, className }: { checks: ComplianceCheck[]; compact?: boolean; className?: string }) {
  const ordered = [...checks].sort((a, b) => ["block", "warn", "pass"].indexOf(a.severity) - ["block", "warn", "pass"].indexOf(b.severity));
  return (
    <ul className={cn("flex flex-col gap-2", className)} aria-label="Compliance checks">
      {ordered.map((c) => (
        <li key={c.id} className="flex items-start gap-2 text-13">
          {ICON[c.severity]}
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-1.5 text-text-primary">{c.label}<Badge tone={TONE[c.severity]}>{WORD[c.severity]}</Badge></span>
            {!(compact && c.severity === "pass") && <span className="text-text-secondary">{c.explanation}</span>}
            {c.rule && !compact && <span className="text-12 text-text-muted">Rule: {c.rule}</span>}
            {c.fixHref && c.severity === "block" && <AppLink href={c.fixHref} className="text-12 text-accent-text underline">Resolve this</AppLink>}
          </span>
        </li>
      ))}
    </ul>
  );
}

const LEVEL_LABEL: Record<KycLevel, string> = { none: "Not verified", basic: "Basic", advanced: "Advanced", enhanced: "Enhanced" };
export function KycBadge({ level }: { level: KycLevel }) {
  return (
    <Badge tone={level === "enhanced" ? "positive" : level === "none" ? "warning" : "info"}>
      <ShieldCheck strokeWidth={1.5} aria-hidden />
      KYC: {LEVEL_LABEL[level]}
    </Badge>
  );
}
