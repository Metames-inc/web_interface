import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils/cn";

/**
 * PLACEHOLDER mark (Q7). Mirrors public/brand/logo.svg; inline so it inherits currentColor.
 * Replace both when the real logo file is supplied. Do not design a logo here.
 */
export function Logo({ withWordmark = true, className }: { withWordmark?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-text-primary", className)}>
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={1.5} className="size-6" aria-hidden>
        <circle cx="16" cy="16" r="13" />
        <circle cx="16" cy="16" r="8" />
      </svg>
      {withWordmark ? <span className="text-16 font-semibold tracking-tight">{t.app.name}</span> : <span className="sr-only">{t.app.name}</span>}
    </span>
  );
}
