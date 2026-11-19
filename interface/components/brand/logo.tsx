import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils/cn";

/**
 * ASSUMPTION (D19): vector redraw of the AssetsAI mark from the supplied raster (8-blade aperture swirl,
 * light top-left to dark bottom-right, offset aperture). Replace with the official SVG when supplied (Q7).
 * Blades use currentColor at graded opacity so the mark keeps its form in both themes (inverts on dark).
 */
const BLADES: [string, number][] = [
  ["M2.00 50.00A48 48 0 0 1 16.06 16.06Q51.66 21.25 65.16 47.21A14 14 0 0 0 57.92 39.31Q30.84 28.50 2.00 50.00Z", 0.21],
  ["M16.06 16.06A48 48 0 0 1 50.00 2.00Q71.50 30.84 64.69 57.92A14 14 0 0 0 65.16 47.21Q51.66 21.25 16.06 16.06Z", 0.21],
  ["M50.00 2.00A48 48 0 0 1 83.94 16.06Q78.75 51.66 56.79 65.16A14 14 0 0 0 64.69 57.92Q71.50 30.84 50.00 2.00Z", 0.43],
  ["M83.94 16.06A48 48 0 0 1 98.00 50.00Q69.16 71.50 46.08 64.69A14 14 0 0 0 56.79 65.16Q78.75 51.66 83.94 16.06Z", 0.75],
  ["M98.00 50.00A48 48 0 0 1 83.94 83.94Q48.34 78.75 38.84 56.79A14 14 0 0 0 46.08 64.69Q69.16 71.50 98.00 50.00Z", 0.97],
  ["M83.94 83.94A48 48 0 0 1 50.00 98.00Q28.50 69.16 39.31 46.08A14 14 0 0 0 38.84 56.79Q48.34 78.75 83.94 83.94Z", 0.97],
  ["M50.00 98.00A48 48 0 0 1 16.06 83.94Q21.25 48.34 47.21 38.84A14 14 0 0 0 39.31 46.08Q28.50 69.16 50.00 98.00Z", 0.75],
  ["M16.06 83.94A48 48 0 0 1 2.00 50.00Q30.84 28.50 57.92 39.31A14 14 0 0 0 47.21 38.84Q21.25 48.34 16.06 83.94Z", 0.43],
];

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" className={cn("size-7 shrink-0", className)} aria-hidden>
      {BLADES.map(([d, o]) => (
        <path key={d.slice(0, 16)} d={d} fillOpacity={o} stroke="currentColor" strokeOpacity={0.3} strokeWidth={0.5} />
      ))}
    </svg>
  );
}

export function Logo({ withWordmark = true, className }: { withWordmark?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-text-primary", className)}>
      <LogoMark />
      {withWordmark ? (
        <span className="font-wordmark text-16 font-bold tracking-tight">{t.app.name}</span>
      ) : (
        <span className="sr-only">{t.app.name}</span>
      )}
    </span>
  );
}
