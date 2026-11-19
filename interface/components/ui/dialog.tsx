"use client";

import { X } from "lucide-react";
import { Dialog as D } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { IconButton } from "./button";

export const DialogRoot = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

function Overlay() {
  return <D.Overlay className="fixed inset-0 z-40 bg-overlay" />;
}

function Header({ title, description }: { title: ReactNode; description?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <D.Title className="text-16 font-semibold text-text-primary">{title}</D.Title>
        {description ? (
          <D.Description className="text-13 text-text-secondary">{description}</D.Description>
        ) : (
          <D.Description className="sr-only">{typeof title === "string" ? title : "Dialog"}</D.Description>
        )}
      </div>
      <D.Close asChild>
        <IconButton label="Close" icon={<X strokeWidth={1.5} />} size="sm" showTooltip={false} />
      </D.Close>
    </div>
  );
}

export function DialogContent({
  title,
  description,
  children,
  footer,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <D.Portal>
      <Overlay />
      <D.Content
        className={cn(
          "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-auto rounded-md border border-border-strong bg-surface-raised p-5 shadow-overlay",
          className,
        )}
      >
        <Header title={title} description={description} />
        {children}
        {footer && <div className="flex flex-wrap justify-end gap-2">{footer}</div>}
      </D.Content>
    </D.Portal>
  );
}

/** Sheet = side drawer (detail drawers, mobile navigation, context panel). */
export function SheetContent({
  title,
  description,
  children,
  side = "right",
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  side?: "right" | "left" | "bottom";
  className?: string;
}) {
  return (
    <D.Portal>
      <Overlay />
      <D.Content
        className={cn(
          "fixed z-50 flex flex-col gap-4 overflow-auto border-border-strong bg-surface-raised p-5 shadow-overlay",
          side === "right" && "inset-y-0 right-0 w-full max-w-md border-l",
          side === "left" && "inset-y-0 left-0 w-full max-w-xs border-r",
          side === "bottom" && "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-md border-t",
          className,
        )}
      >
        <Header title={title} description={description} />
        {children}
      </D.Content>
    </D.Portal>
  );
}
