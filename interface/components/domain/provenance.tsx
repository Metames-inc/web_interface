"use client";

import { Database } from "lucide-react";
import { useSource } from "@/lib/data/queries";
import { formatAsOf } from "@/lib/format";
import { useFormatPrefs } from "@/lib/format/use-format";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils/cn";
import type { ISODateTime } from "@/types/money";
import type { SourceId } from "@/types/source";
import { Badge } from "../ui/badge";
import { PopoverContent, PopoverRoot, PopoverTrigger } from "../ui/popover";
import { Tooltip } from "../ui/tooltip";

/** Source name; opens details (provider, description, licence). */
export function SourceChip({ sourceId, className }: { sourceId: SourceId; className?: string }) {
  const { data: source, isLoading } = useSource(sourceId);
  const name = source?.name ?? (isLoading ? "Loading source" : "Unknown source");
  return (
    <PopoverRoot>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-5 max-w-full items-center gap-1 rounded-sm border border-border px-1.5 text-12 text-text-secondary transition-state hover:border-border-strong hover:text-text-primary",
            className,
          )}
        >
          <Database className="size-3 shrink-0" strokeWidth={1.5} aria-hidden />
          <span className="sr-only">{t.data.source}: </span>
          <span className="truncate">{name}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent aria-label={`${t.data.source}: ${name}`}>
        {source ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-14 font-medium">{source.name}</p>
              {source.isSample && <Badge>{t.sample.badge}</Badge>}
            </div>
            <p className="text-13 text-text-secondary">{source.description}</p>
            {source.licenseNote && <p className="text-12 text-text-muted">{source.licenseNote}</p>}
            <p className="font-mono text-12 text-text-muted">{source.id}</p>
          </div>
        ) : (
          <p className="text-13 text-text-secondary">{name}</p>
        )}
      </PopoverContent>
    </PopoverRoot>
  );
}

/** As-of timestamp: relative text visible, absolute (with time zone) in <time> and tooltip. */
export function AsOf({ asOf, staleAfterMinutes, className }: { asOf: ISODateTime; staleAfterMinutes?: number; className?: string }) {
  const { locale, timeZone, now } = useFormatPrefs();
  const f = formatAsOf(asOf, { now, locale, timeZone, ...(staleAfterMinutes !== undefined ? { staleAfterMinutes } : {}) });
  return (
    <Tooltip content={`${t.data.asOf} ${f.absolute}`}>
      <span tabIndex={0} className={cn("inline-flex items-center gap-1 text-12 whitespace-nowrap text-text-muted", className)}>
        <span className="sr-only">{t.data.asOf} </span>
        <time dateTime={f.iso}>{f.relative}</time>
        <span className="sr-only">, {f.absolute}</span>
        {f.isStale && (
          <Badge tone="warning" className="ml-1">
            {t.data.stale}
          </Badge>
        )}
      </span>
    </Tooltip>
  );
}

export function Provenance({ sourceId, asOf, staleAfterMinutes, className }: { sourceId: SourceId; asOf: ISODateTime; staleAfterMinutes?: number; className?: string }) {
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      <SourceChip sourceId={sourceId} />
      <AsOf asOf={asOf} {...(staleAfterMinutes !== undefined ? { staleAfterMinutes } : {})} />
    </span>
  );
}
