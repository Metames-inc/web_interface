"use client";

import { Command } from "cmdk";
import { Check, ChevronsUpDown } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils/cn";
import { PopoverContent, PopoverRoot, PopoverTrigger } from "./popover";

export interface ComboboxOption {
  value: string;
  label: string;
  hint?: string;
}

/** Searchable single-select (asset picker in Compare / Strategy spec). */
export function Combobox({
  value,
  onValueChange,
  options,
  placeholder = "Select",
  searchPlaceholder = "Search",
  emptyText = "No matches",
  id,
  "aria-label": ariaLabel,
  className,
}: {
  value: string | null;
  onValueChange: (v: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  id?: string;
  "aria-label"?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const selected = options.find((o) => o.value === value);
  return (
    <PopoverRoot open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          {...(id ? { id } : {})}
          {...(ariaLabel ? { "aria-label": ariaLabel } : {})}
          className={cn(
            "inline-flex h-(--control-h) w-full items-center justify-between gap-2 rounded-sm border border-border-strong bg-surface-raised px-3 text-left text-14 transition-state hover:border-text-secondary",
            selected ? "text-text-primary" : "text-text-muted",
            className,
          )}
        >
          <span className="truncate">{selected?.label ?? placeholder}</span>
          <ChevronsUpDown className="size-4 shrink-0 text-text-secondary" strokeWidth={1.5} aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-64 p-0">
        <Command className="flex flex-col" label={ariaLabel ?? placeholder}>
          <Command.Input
            placeholder={searchPlaceholder}
            className="h-(--control-h) border-b border-border bg-transparent px-3 text-14 text-text-primary placeholder:text-text-muted focus-visible:outline-none"
          />
          <Command.List id={listId} className="max-h-64 overflow-auto p-1">
            <Command.Empty className="px-2 py-3 text-13 text-text-muted">{emptyText}</Command.Empty>
            {options.map((o) => (
              <Command.Item
                key={o.value}
                value={`${o.label} ${o.hint ?? ""} ${o.value}`}
                onSelect={() => {
                  onValueChange(o.value);
                  setOpen(false);
                }}
                className="flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-14 text-text-primary data-[selected=true]:bg-surface-hover"
              >
                <Check
                  className={cn("size-4 text-accent-text", o.value === value ? "opacity-100" : "opacity-0")}
                  strokeWidth={1.5}
                  aria-hidden
                />
                <span className="flex-1 truncate">{o.label}</span>
                {o.hint && <span className="font-mono text-12 text-text-muted">{o.hint}</span>}
              </Command.Item>
            ))}
          </Command.List>
        </Command>
      </PopoverContent>
    </PopoverRoot>
  );
}
