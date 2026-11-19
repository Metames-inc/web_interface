"use client";

import { DropdownMenu as M } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export const MenuRoot = M.Root;
export const MenuTrigger = M.Trigger;

export function MenuContent({ children, align = "end", side = "bottom", className }: { children: ReactNode; align?: "start" | "end" | "center"; side?: "top" | "bottom" | "right" | "left"; className?: string }) {
  return (
    <M.Portal>
      <M.Content align={align} side={side} sideOffset={6} collisionPadding={12} className={cn("z-50 min-w-48 rounded-md border border-border-strong bg-surface-raised p-1 shadow-overlay", className)}>
        {children}
      </M.Content>
    </M.Portal>
  );
}

export function MenuItem({ children, onSelect, destructive, icon }: { children: ReactNode; onSelect?: () => void; destructive?: boolean; icon?: ReactNode }) {
  return (
    <M.Item
      {...(onSelect ? { onSelect } : {})}
      className={cn(
        "flex h-(--control-h) cursor-default select-none items-center gap-2 rounded-sm px-2 text-14 outline-none data-highlighted:bg-surface-hover [&_svg]:size-4",
        destructive ? "text-negative" : "text-text-primary",
      )}
    >
      {icon}
      {children}
    </M.Item>
  );
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <M.Label className="px-2 py-1.5 text-12 text-text-muted">{children}</M.Label>;
}
export function MenuSeparator() {
  return <M.Separator className="my-1 h-px bg-border" />;
}
