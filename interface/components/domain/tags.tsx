"use client";

import { Check, Circle, CircleDot, OctagonAlert, TriangleAlert, Info, X, MessageSquareText } from "lucide-react";
import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { DISCLAIMER_SHORT } from "@/lib/copy/legal";
import { TIMELINE_STAGES } from "@/lib/strategy/machine";
import { cn } from "@/lib/utils/cn";
import type { AssetClass } from "@/types/asset";
import type { Confidence, ContextRef } from "@/types/assistant";
import type { RiskSeverity } from "@/types/portfolio";
import type { StrategyStatus } from "@/types/strategy";
import { useContextStore } from "@/stores/context.store";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Tooltip } from "../ui/tooltip";

export function SimulationBadge({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <Tooltip content={t.simulation.tooltip}>
      <Badge tone="simulation" tabIndex={0} className={cn("uppercase tracking-wide", className)}>
        {t.simulation.badge}
        {!compact && <span className="sr-only">. {t.simulation.tooltip}</span>}
      </Badge>
    </Tooltip>
  );
}

export function SampleDataLabel({ className }: { className?: string }) {
  return <Badge className={className}>{t.sample.badge}</Badge>;
}

export function AssetClassTag({ assetClass, className }: { assetClass: AssetClass; className?: string }) {
  return <Badge className={className}>{t.assetClass[assetClass]}</Badge>;
}

const CONF_BARS: Record<Confidence, number> = { low: 1, medium: 2, high: 3 };

/** Confidence is stated in words and with a 3-step meter; the reason is always visible. */
export function ConfidenceTag({ level, reason, className }: { level: Confidence; reason: string; className?: string }) {
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-2 gap-y-1", className)}>
      <Badge tone="info">
        <span className="flex items-end gap-px" aria-hidden>
          {[1, 2, 3].map((i) => (
            <span key={i} className={cn("w-0.5 rounded-full", i <= CONF_BARS[level] ? "bg-info" : "bg-border-strong")} style={{ height: `${4 + i * 2}px` }} />
          ))}
        </span>
        {t.confidence[level]}
      </Badge>
      <span className="text-12 text-text-secondary">
        <span className="text-text-muted">{t.confidence.reason}: </span>
        {reason}
      </span>
    </span>
  );
}

const RISK = {
  low: { tone: "info", Icon: Info },
  medium: { tone: "warning", Icon: TriangleAlert },
  high: { tone: "negative", Icon: OctagonAlert },
} as const;

/** Severity carried by text and icon shape, not only colour. */
export function RiskFlag({ severity, children, className }: { severity: RiskSeverity; children?: ReactNode; className?: string }) {
  const { tone, Icon } = RISK[severity];
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Badge tone={tone}>
        <Icon strokeWidth={1.5} aria-hidden />
        {t.risk[severity]}
      </Badge>
      {children && <span className="text-13 text-text-primary">{children}</span>}
    </span>
  );
}

/** Fact: plain, solid; every item has source + as-of. */
export function FactBlock({ children, className, label = t.blocks.fact }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <section aria-label={label} className={cn("flex flex-col gap-2", className)}>
      <h4 className="text-12 font-medium tracking-wide text-text-secondary uppercase">{label}</h4>
      <div className="flex flex-col gap-2 text-14 text-text-primary">{children}</div>
    </section>
  );
}

/**
 * Inference: visually distinct from fact — tinted surface, dashed left rule, explicit label,
 * mandatory confidence + reason (brief 2, 6.1).
 */
export function InferenceBlock({
  children,
  confidence,
  reason,
  className,
}: {
  children: ReactNode;
  confidence: Confidence;
  reason: string;
  className?: string;
}) {
  return (
    <section aria-label={t.blocks.inference} className={cn("flex flex-col gap-2 rounded-sm border-l-2 border-dashed border-info bg-surface py-3 pr-3 pl-4", className)}>
      <h4 className="text-12 font-medium tracking-wide text-info uppercase">{t.blocks.inference}</h4>
      <div className="text-14 text-text-primary">{children}</div>
      <ConfidenceTag level={confidence} reason={reason} />
    </section>
  );
}

export function DisclaimerLine({ className }: { className?: string }) {
  return <p className={cn("text-12 text-text-muted", className)}>{DISCLAIMER_SHORT}</p>;
}

type StageState = "complete" | "current" | "upcoming" | "terminal";

/** Lifecycle Draft → … → Completed / Cancelled / Expired (brief 6.5). */
export function StatusTimeline({ status, className }: { status: StrategyStatus; className?: string }) {
  const terminalAlt = status === "cancelled" || status === "expired";
  const effective: StrategyStatus = status === "paused" ? "active" : status;
  const stages: StrategyStatus[] = terminalAlt ? [...TIMELINE_STAGES.slice(0, -1), status] : [...TIMELINE_STAGES];
  const currentIdx = terminalAlt ? stages.length - 1 : stages.indexOf(effective);
  return (
    <ol className={cn("flex flex-wrap items-center gap-x-1 gap-y-2", className)} aria-label="Strategy lifecycle">
      {stages.map((s, i) => {
        const state: StageState = terminalAlt && i === currentIdx ? "terminal" : i < currentIdx ? "complete" : i === currentIdx ? (status === "completed" ? "complete" : "current") : "upcoming";
        const label = s === "active" && status === "paused" ? `${t.strategyStatus.active}, paused` : t.strategyStatus[s];
        return (
          <li key={s} className="flex items-center gap-1" {...(i === currentIdx ? { "aria-current": "step" as const } : {})}>
            <span
              className={cn(
                "inline-flex h-6 items-center gap-1 rounded-sm border px-2 text-12",
                state === "complete" && "border-border-strong text-text-primary",
                state === "current" && "border-accent bg-accent-subtle font-medium text-text-primary",
                state === "upcoming" && "border-border text-text-muted",
                state === "terminal" && "border-negative text-negative",
              )}
            >
              {state === "complete" && <Check className="size-3" strokeWidth={2} aria-hidden />}
              {state === "current" && <CircleDot className="size-3 text-accent-text" strokeWidth={2} aria-hidden />}
              {state === "upcoming" && <Circle className="size-3" strokeWidth={1.5} aria-hidden />}
              {state === "terminal" && <X className="size-3" strokeWidth={2} aria-hidden />}
              {label}
              <span className="sr-only">, {state === "terminal" ? "ended" : state}</span>
            </span>
            {i < stages.length - 1 && <span aria-hidden className="h-px w-3 bg-border-strong" />}
          </li>
        );
      })}
    </ol>
  );
}

const CTX_KIND: Record<ContextRef["kind"], string> = {
  asset: "Asset",
  portfolio: "Portfolio",
  strategy: "Strategy",
  comparison: "Comparison",
  view: "View",
};

export function ContextChip({ context, onRemove, className }: { context: ContextRef; onRemove?: () => void; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 max-w-full items-center gap-1 rounded-sm border border-border-strong bg-surface-raised pr-1 pl-2 text-12 text-text-primary", className)}>
      <span className="text-text-muted">{CTX_KIND[context.kind]}:</span>
      <span className="truncate">{context.label}</span>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`${t.actions.remove} ${context.label}`} className="ml-0.5 rounded-sm p-0.5 text-text-secondary hover:text-text-primary">
          <X className="size-3" strokeWidth={1.5} aria-hidden />
        </button>
      )}
    </span>
  );
}

/** Sends a widget's context to the assistant (brief 4.8). Phase 2 routes to the assistant. */
export function AskAboutThis({ context, onAsk, className }: { context: ContextRef; onAsk?: (c: ContextRef) => void; className?: string }) {
  const attach = useContextStore((s) => s.attach);
  return (
    <Button
      size="sm"
      variant="ghost"
      className={className}
      aria-label={`${t.actions.askAboutThis}: ${context.label}`}
      onClick={() => {
        attach(context);
        onAsk?.(context);
      }}
    >
      <MessageSquareText strokeWidth={1.5} aria-hidden />
      <span className="hidden sm:inline">{t.actions.askAboutThis}</span>
    </Button>
  );
}
