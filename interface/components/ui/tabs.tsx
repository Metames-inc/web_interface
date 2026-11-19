"use client";

import { Tabs as T } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export const Tabs = T.Root;

export function TabsList({ children, className, "aria-label": label }: { children: ReactNode; className?: string; "aria-label": string }) {
  return (
    <T.List aria-label={label} className={cn("flex gap-1 overflow-x-auto border-b border-border", className)}>
      {children}
    </T.List>
  );
}

export function TabsTrigger({ value, children }: { value: string; children: ReactNode }) {
  return (
    <T.Trigger
      value={value}
      className="-mb-px inline-flex h-(--control-h) shrink-0 items-center border-b-2 border-transparent px-3 text-14 text-text-secondary transition-state hover:text-text-primary data-[state=active]:border-accent data-[state=active]:font-medium data-[state=active]:text-text-primary"
    >
      {children}
    </T.Trigger>
  );
}

export function TabsContent({ value, children, className }: { value: string; children: ReactNode; className?: string }) {
  return (
    <T.Content value={value} className={cn("pt-4", className)}>
      {children}
    </T.Content>
  );
}
