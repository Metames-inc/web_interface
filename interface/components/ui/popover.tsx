"use client";

import { Popover as P } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export const PopoverRoot = P.Root;
export const PopoverTrigger = P.Trigger;
export const PopoverAnchor = P.Anchor;

export function PopoverContent({
  children,
  className,
  align = "start",
  side = "bottom",
  ...rest
}: {
  children: ReactNode;
  className?: string;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
  "aria-label"?: string;
}) {
  return (
    <P.Portal>
      <P.Content
        align={align}
        side={side}
        sideOffset={6}
        collisionPadding={16}
        className={cn(
          "z-50 w-80 max-w-[calc(100vw-2rem)] rounded-md border border-border-strong bg-surface-raised p-4 text-14 text-text-primary shadow-overlay",
          className,
        )}
        {...rest}
      >
        {children}
      </P.Content>
    </P.Portal>
  );
}
