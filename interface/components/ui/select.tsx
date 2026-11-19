"use client";

import { Check, ChevronDown } from "lucide-react";
import { Select as S } from "radix-ui";
import { cn } from "@/lib/utils/cn";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export function Select({
  value,
  onValueChange,
  options,
  placeholder = "Select",
  id,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  disabled,
  className,
}: {
  value: string | undefined;
  onValueChange: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string | undefined;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <S.Root {...(value !== undefined ? { value } : {})} onValueChange={onValueChange} {...(disabled ? { disabled } : {})}>
      <S.Trigger
        {...(id ? { id } : {})}
        {...(ariaLabel ? { "aria-label": ariaLabel } : {})}
        {...(describedBy ? { "aria-describedby": describedBy } : {})}
        className={cn(
          "inline-flex h-(--control-h) w-full items-center justify-between gap-2 whitespace-nowrap rounded-sm [&>span]:truncate border border-border-strong bg-surface-raised px-3 text-14 text-text-primary transition-state hover:border-text-secondary disabled:cursor-not-allowed disabled:opacity-50 data-placeholder:text-text-muted",
          className,
        )}
      >
        <S.Value placeholder={placeholder} />
        <S.Icon>
          <ChevronDown className="size-4 text-text-secondary" strokeWidth={1.5} aria-hidden />
        </S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper"
          sideOffset={4}
          className="z-50 max-h-72 min-w-(--radix-select-trigger-width) overflow-hidden rounded-sm border border-border-strong bg-surface-raised shadow-overlay"
        >
          <S.Viewport className="p-1">
            {options.map((o) => (
              <S.Item
                key={o.value}
                value={o.value}
                {...(o.disabled ? { disabled: true } : {})}
                className="relative flex h-(--control-h) cursor-default select-none items-center rounded-sm pr-8 pl-2 text-14 text-text-primary outline-none data-disabled:opacity-50 data-highlighted:bg-surface-hover"
              >
                <S.ItemText>{o.label}</S.ItemText>
                <S.ItemIndicator className="absolute right-2">
                  <Check className="size-4 text-accent-text" strokeWidth={1.5} aria-hidden />
                </S.ItemIndicator>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
}
