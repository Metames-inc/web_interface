"use client";

import { X } from "lucide-react";
import { Toast as T } from "radix-ui";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Button } from "./button";

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

const ToastContext = createContext<((t: Omit<ToastItem, "id">) => void) | null>(null);

/** Radix Toast (no extra dependency). Used for undo after delete, state changes, exports. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((t: Omit<ToastItem, "id">) => setItems((xs) => [...xs, { ...t, id: Date.now() + Math.random() }]), []);
  return (
    <ToastContext.Provider value={push}>
      <T.Provider swipeDirection="right" duration={6000}>
        {children}
        {items.map((it) => (
          <T.Root
            key={it.id}
            onOpenChange={(open) => !open && setItems((xs) => xs.filter((x) => x.id !== it.id))}
            className="flex items-start gap-3 rounded-md border border-border-strong bg-surface-raised p-3 shadow-overlay"
          >
            <div className="flex flex-1 flex-col gap-0.5">
              <T.Title className="text-14 font-medium text-text-primary">{it.title}</T.Title>
              {it.description && <T.Description className="text-13 text-text-secondary">{it.description}</T.Description>}
            </div>
            {it.action && (
              <T.Action asChild altText={it.action.label}>
                <Button size="sm" onClick={it.action.onClick}>
                  {it.action.label}
                </Button>
              </T.Action>
            )}
            <T.Close aria-label="Dismiss" className="rounded-sm p-1 text-text-secondary hover:text-text-primary">
              <X className="size-4" strokeWidth={1.5} aria-hidden />
            </T.Close>
          </T.Root>
        ))}
        <T.Viewport className="fixed right-4 bottom-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 outline-none" />
      </T.Provider>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
