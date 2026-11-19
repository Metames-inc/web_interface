"use client";

import {
  columnVisibilityFeature,
  createSortedRowModel,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Columns3 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils/cn";
import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { PopoverContent, PopoverRoot, PopoverTrigger } from "./popover";

const features = tableFeatures({
  rowSortingFeature,
  columnVisibilityFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns,
});

export interface DataColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Raw value used ONLY for sorting; never rendered. */
  sortValue?: (row: T) => number | string | null | undefined;
  align?: "left" | "right";
  hideable?: boolean;
  defaultHidden?: boolean;
  /** Shown as the card title on mobile. */
  primary?: boolean;
  className?: string;
}

/**
 * Dense, sortable table with configurable columns (brief 4.8). Numeric columns are
 * right-aligned with tabular figures. Below the md breakpoint rows collapse into cards (brief 9).
 */
export function DataTable<T extends RowData>({
  data,
  columns,
  caption,
  getRowId,
  initialSort,
  onRowClick,
  toolbar,
  emptyState,
}: {
  data: T[];
  columns: DataColumn<T>[];
  /** Required for assistive tech; visually hidden. */
  caption: string;
  getRowId: (row: T) => string;
  initialSort?: SortingState;
  onRowClick?: (row: T) => void;
  toolbar?: ReactNode;
  emptyState?: ReactNode;
}) {
  const [sorting, setSorting] = useState<SortingState>(initialSort ?? []);
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(columns.filter((c) => c.defaultHidden).map((c) => [c.id, false])),
  );

  const defs = useMemo(
    () =>
      columns.map(
        (c) =>
          ({
            id: c.id,
            header: c.header,
            accessorFn: (row: T) => c.sortValue?.(row) ?? null,
            enableSorting: !!c.sortValue,
            enableHiding: c.hideable ?? false,
            sortUndefined: "last",
            cell: () => null,
          }) as ColumnDef<typeof features, T, unknown>,
      ),
    [columns],
  );
  const byId = useMemo(() => new Map(columns.map((c) => [c.id, c])), [columns]);

  const table = useTable({
    features,
    columns: defs,
    data,
    getRowId: (row: T) => getRowId(row),
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
  });

  const rows = table.getRowModel().rows;
  const visible = table.getVisibleLeafColumns();
  const hideable = table.getAllLeafColumns().filter((c) => c.getCanHide());
  const primary = columns.find((c) => c.primary) ?? columns[0];

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      {(toolbar || hideable.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">{toolbar}</div>
          {hideable.length > 0 && (
            <PopoverRoot>
              <PopoverTrigger asChild>
                <Button size="sm" variant="ghost" className="hidden md:inline-flex">
                  <Columns3 strokeWidth={1.5} aria-hidden />
                  {t.actions.columns}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-60" aria-label="Choose visible columns">
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1 text-13 font-medium text-text-primary">Visible columns</legend>
                  {hideable.map((col) => (
                    <Checkbox
                      key={col.id}
                      checked={col.getIsVisible()}
                      onCheckedChange={(v) => col.toggleVisibility(v)}
                      label={byId.get(col.id)?.header ?? col.id}
                    />
                  ))}
                </fieldset>
              </PopoverContent>
            </PopoverRoot>
          )}
        </div>
      )}

      {rows.length === 0 && emptyState ? (
        emptyState
      ) : (
        <>
          {/* Desktop / tablet: dense table */}
          <div className="relative hidden overflow-x-auto rounded-md border border-border md:block">
            <table className="w-full border-collapse text-14">
              <caption className="sr-only">{caption}</caption>
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b border-border bg-surface">
                    {hg.headers.map((h) => {
                      const col = byId.get(h.column.id)!;
                      const dir = h.column.getIsSorted();
                      const right = col.align === "right";
                      return (
                        <th
                          key={h.id}
                          scope="col"
                          aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : h.column.getCanSort() ? "none" : undefined}
                          className={cn("h-(--row-h) px-(--cell-px) text-12 font-medium whitespace-nowrap text-text-secondary", right ? "text-right" : "text-left")}
                        >
                          {h.column.getCanSort() ? (
                            <button
                              type="button"
                              onClick={h.column.getToggleSortingHandler()}
                              className={cn("inline-flex items-center gap-1 rounded-sm hover:text-text-primary", right && "flex-row-reverse")}
                            >
                              {col.header}
                              {dir === "asc" ? (
                                <ArrowUp className="size-3.5 text-accent-text" strokeWidth={1.5} aria-hidden />
                              ) : dir === "desc" ? (
                                <ArrowDown className="size-3.5 text-accent-text" strokeWidth={1.5} aria-hidden />
                              ) : (
                                <ArrowUpDown className="size-3.5 opacity-60" strokeWidth={1.5} aria-hidden />
                              )}
                              <span className="sr-only">
                                , {dir === "asc" ? t.actions.sortAscending : dir === "desc" ? t.actions.sortDescending : t.actions.notSorted}
                              </span>
                            </button>
                          ) : (
                            col.header
                          )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                    {...(onRowClick
                      ? {
                          tabIndex: 0,
                          "aria-label": `Open ${String(primary?.sortValue?.(row.original) ?? "row")}`,
                          onKeyDown: (e: React.KeyboardEvent) => {
                            if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                              e.preventDefault();
                              onRowClick(row.original);
                            }
                          },
                        }
                      : {})}
                    className={cn("border-b border-border last:border-b-0 hover:bg-surface-hover focus-visible:bg-surface-hover", onRowClick && "cursor-pointer")}
                  >
                    {visible.map((vc) => {
                      const col = byId.get(vc.id)!;
                      return (
                        <td
                          key={vc.id}
                          className={cn(
                            "h-(--row-h) px-(--cell-px) whitespace-nowrap",
                            col.align === "right" && "text-right tabular",
                            col.className,
                          )}
                        >
                          {col.cell(row.original)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile: cards */}
          <ul className="flex flex-col gap-2 md:hidden" aria-label={caption}>
            {rows.map((row) => (
              <li key={row.id} className="rounded-md border border-border bg-surface-raised p-3">
                <div className="mb-2 text-14 font-medium text-text-primary">{primary?.cell(row.original)}</div>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                  {visible
                    .map((vc) => byId.get(vc.id)!)
                    .filter((c) => c !== primary)
                    .map((c) => (
                      <div key={c.id} className="flex flex-col">
                        <dt className="text-12 text-text-muted">{c.header}</dt>
                        <dd className="text-13 text-text-primary tabular">{c.cell(row.original)}</dd>
                      </div>
                    ))}
                </dl>
                {onRowClick && (
                  <Button size="sm" variant="link" className="mt-2" onClick={() => onRowClick(row.original)}>
                    Open
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
