"use client";

import { useId, useState, type ReactNode } from "react";
import { Line, LineChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { formatDate, formatNumber } from "@/lib/format";
import { useFormatPrefs } from "@/lib/format/use-format";
import type { ISODateTime } from "@/types/money";
import type { SourceId } from "@/types/source";
import { Provenance } from "../domain/provenance";
import { Button } from "../ui/button";

/** Every chart: title, units, as-of, source, and a table fallback (brief 4.6). */
export function ChartFrame({
  title,
  units,
  sourceId,
  asOf,
  children,
  table,
}: {
  title: string;
  units: string;
  sourceId: SourceId;
  asOf: ISODateTime;
  children: ReactNode;
  table: ReactNode;
}) {
  const [showTable, setShowTable] = useState(false);
  const id = useId();
  return (
    <figure aria-labelledby={`${id}-t`} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <figcaption id={`${id}-t`} className="text-14 font-medium text-text-primary">
            {title}
          </figcaption>
          <p className="text-12 text-text-muted">Units: {units}</p>
        </div>
        <Button size="sm" variant="ghost" aria-pressed={showTable} onClick={() => setShowTable((v) => !v)}>
          {showTable ? "Show chart" : "Show data table"}
        </Button>
      </div>
      {showTable ? <div className="max-h-56 overflow-auto rounded-sm border border-border" tabIndex={0} role="region" aria-label={`${title}, data table`}>{table}</div> : <div aria-hidden>{children}</div>}
      {!showTable && <div className="sr-only">{table}</div>}
      <Provenance sourceId={sourceId} asOf={asOf} />
    </figure>
  );
}

export interface SeriesPoint {
  t: string;
  v: number;
}

/** Thin line, single accent focus series, optional grey context series. */
export function LineChartMini({
  title,
  units,
  sourceId,
  asOf,
  focus,
  focusLabel,
  context,
  height = 180,
  digits = 2,
}: {
  title: string;
  units: string;
  sourceId: SourceId;
  asOf: ISODateTime;
  focus: SeriesPoint[];
  focusLabel: string;
  context?: { label: string; points: SeriesPoint[] }[];
  height?: number;
  digits?: number;
}) {
  const { locale, timeZone } = useFormatPrefs();
  const merged = focus.map((p, i) => ({
    t: p.t,
    focus: p.v,
    ...Object.fromEntries((context ?? []).map((c, j) => [`c${j}`, c.points[i]?.v])),
  }));
  const fmtDate = (s: string) => formatDate(s, { locale, timeZone: "UTC", style: "date" });
  const fmtNum = (n: number) => formatNumber(n, { locale, digits });
  const table = (
    <table className="w-full text-13">
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr className="bg-surface text-12 text-text-secondary">
            <th scope="col" className="px-2 py-1 text-left font-medium">Date</th>
            <th scope="col" className="px-2 py-1 text-right font-medium">{focusLabel}</th>
            {(context ?? []).map((c) => (
              <th key={c.label} scope="col" className="px-2 py-1 text-right font-medium">{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {merged.map((r) => (
            <tr key={r.t} className="border-t border-border">
              <td className="px-2 py-1">{fmtDate(r.t)}</td>
              <td className="px-2 py-1 text-right tabular">{fmtNum(r.focus)}</td>
              {(context ?? []).map((c, j) => (
                <td key={c.label} className="px-2 py-1 text-right tabular">{fmtNum(Number((r as Record<string, unknown>)[`c${j}`]))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
  );
  void timeZone;
  return (
    <ChartFrame title={title} units={units} sourceId={sourceId} asOf={asOf} table={table}>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart accessibilityLayer={false} data={merged} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--chart-grid)" strokeWidth={1} vertical={false} />
            <XAxis dataKey="t" tickFormatter={fmtDate} tick={{ fill: "var(--text-muted)", fontSize: 12 }} axisLine={{ stroke: "var(--border)" }} tickLine={false} minTickGap={48} />
            <YAxis tickFormatter={fmtNum} tick={{ fill: "var(--text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} width={64} domain={["auto", "auto"]} />
            <RTooltip
              contentStyle={{ background: "var(--surface-raised)", border: "1px solid var(--border-strong)", borderRadius: 6, fontSize: 12, color: "var(--text-primary)" }}
              labelFormatter={(l) => fmtDate(String(l))}
              formatter={(v) => fmtNum(Number(v))}
            />
            {(context ?? []).map((c, j) => (
              <Line key={c.label} type="linear" dataKey={`c${j}`} name={c.label} stroke={`var(--chart-context-${(j % 3) + 1})`} strokeWidth={1} strokeDasharray={j % 2 ? "4 3" : "2 2"} dot={false} isAnimationActive={false} />
            ))}
            <Line type="linear" dataKey="focus" name={focusLabel} stroke="var(--chart-focus)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}
