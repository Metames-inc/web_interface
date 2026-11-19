"use client";

import { Command } from "cmdk";
import { CornerDownLeft, Search } from "lucide-react";
import { Dialog as D } from "radix-ui";
import { useState, type ReactNode } from "react";

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  icon?: ReactNode;
  shortcut?: string;
  onSelect: () => void;
}

/**
 * ⌘K command bar (brief 5.1). Free text is sent to the assistant with the current
 * page context attached; listed items navigate. Wiring to routes happens in Phase 2.
 */
export function CommandBar({
  open,
  onOpenChange,
  items,
  onAsk,
  contextLabel,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  items: CommandItem[];
  onAsk: (text: string) => void;
  contextLabel?: string;
}) {
  const [text, setText] = useState("");
  const groups = [...new Set(items.map((i) => i.group))];
  const ask = () => {
    const v = text.trim();
    if (!v) return;
    onAsk(v);
    setText("");
    onOpenChange(false);
  };
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <D.Content
          aria-describedby={undefined}
          className="fixed top-[12vh] left-1/2 z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-md border border-border-strong bg-surface-raised shadow-overlay"
        >
          <D.Title className="sr-only">Command bar</D.Title>
          <Command label="Command bar" shouldFilter loop>
            <div className="flex items-center gap-2 border-b border-border px-3">
              <Search className="size-4 text-text-muted" strokeWidth={1.5} aria-hidden />
              <Command.Input
                value={text}
                onValueChange={setText}
                placeholder="Ask about any asset, or jump to a page"
                className="h-12 flex-1 bg-transparent text-14 text-text-primary placeholder:text-text-muted focus-visible:outline-none"
              />
            </div>
            {contextLabel && (
              <p className="border-b border-border px-3 py-1.5 text-12 text-text-muted">
                Context attached: <span className="text-text-secondary">{contextLabel}</span>
              </p>
            )}
            <Command.List className="max-h-80 overflow-auto p-1">
              {text.trim() && (
                <Command.Group heading="Assistant" className="px-1 py-1 text-12 text-text-muted [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1">
                  <Command.Item
                    value={`ask ${text}`}
                    forceMount
                    onSelect={ask}
                    className="flex cursor-default items-center gap-2 rounded-sm px-2 py-2 text-14 text-text-primary data-[selected=true]:bg-surface-hover"
                  >
                    <span className="flex-1 truncate">
                      Ask the assistant: <span className="text-text-secondary">{text}</span>
                    </span>
                    <CornerDownLeft className="size-3.5 text-text-muted" strokeWidth={1.5} aria-hidden />
                  </Command.Item>
                </Command.Group>
              )}
              {groups.map((g) => (
                <Command.Group key={g} heading={g} className="px-1 py-1 text-12 text-text-muted [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1">
                  {items
                    .filter((i) => i.group === g)
                    .map((i) => (
                      <Command.Item
                        key={i.id}
                        value={i.label}
                        onSelect={() => {
                          i.onSelect();
                          onOpenChange(false);
                        }}
                        className="flex cursor-default items-center gap-2 rounded-sm px-2 py-2 text-14 text-text-primary data-[selected=true]:bg-surface-hover [&_svg]:size-4 [&_svg]:text-text-secondary"
                      >
                        {i.icon}
                        <span className="flex-1">{i.label}</span>
                        {i.shortcut && <kbd className="font-mono text-12 text-text-muted">{i.shortcut}</kbd>}
                      </Command.Item>
                    ))}
                </Command.Group>
              ))}
              <Command.Empty className="px-3 py-4 text-13 text-text-muted">Press Enter to ask the assistant.</Command.Empty>
            </Command.List>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
