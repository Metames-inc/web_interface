"use client";

import { Check, Minus } from "lucide-react";
import { Checkbox as C, Switch as S } from "radix-ui";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export function Checkbox({
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
}: {
  checked: boolean | "indeterminate";
  onCheckedChange: (v: boolean) => void;
  label: ReactNode;
  description?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-2">
      <C.Root
        id={id}
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        {...(disabled ? { disabled } : {})}
        {...(description ? { "aria-describedby": `${id}-d` } : {})}
        className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-[3px] border border-border-strong bg-surface-raised transition-state data-[state=checked]:border-accent data-[state=checked]:bg-accent data-[state=indeterminate]:border-accent data-[state=indeterminate]:bg-accent disabled:opacity-50"
      >
        <C.Indicator className="text-accent-on">
          {checked === "indeterminate" ? (
            <Minus className="size-3" strokeWidth={2} aria-hidden />
          ) : (
            <Check className="size-3" strokeWidth={2} aria-hidden />
          )}
        </C.Indicator>
      </C.Root>
      <div className="flex flex-col">
        <label htmlFor={id} className={cn("text-14 text-text-primary", disabled && "opacity-50")}>
          {label}
        </label>
        {description && (
          <span id={`${id}-d`} className="text-12 text-text-muted">
            {description}
          </span>
        )}
      </div>
    </div>
  );
}

/** Switch. State is also stated in text ("On"/"Off") so it never relies on position or colour alone. */
export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  showState = true,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  label: ReactNode;
  description?: string;
  disabled?: boolean;
  showState?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col">
        <label htmlFor={id} className={cn("text-14 text-text-primary", disabled && "opacity-50")}>
          {label}
        </label>
        {description && (
          <span id={`${id}-d`} className="text-12 text-text-muted">
            {description}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {showState && (
          <span className="w-6 text-12 text-text-secondary" aria-hidden>
            {checked ? "On" : "Off"}
          </span>
        )}
        <S.Root
          id={id}
          checked={checked}
          onCheckedChange={onCheckedChange}
          {...(disabled ? { disabled } : {})}
          {...(description ? { "aria-describedby": `${id}-d` } : {})}
          className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-border-strong bg-surface-hover transition-state data-[state=checked]:border-accent data-[state=checked]:bg-accent disabled:opacity-50"
        >
          <S.Thumb className="block size-3.5 translate-x-0.5 rounded-full bg-text-secondary transition-state data-[state=checked]:translate-x-[18px] data-[state=checked]:bg-accent-on" />
        </S.Root>
      </div>
    </div>
  );
}
