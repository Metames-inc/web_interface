"use client";

import { ArrowUp, Paperclip, Square } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { ContextChip } from "@/components/domain/tags";
import { Button, IconButton } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { PopoverContent, PopoverRoot, PopoverTrigger } from "@/components/ui/popover";
import { useAssetSearch, useStrategies } from "@/lib/data/hooks";
import { PORTFOLIO } from "@/lib/data/hooks";
import { cn } from "@/lib/utils/cn";
import { useContextStore } from "@/stores/context.store";
import type { AssetId, StrategyId } from "@/types";

function AttachMenu() {
  const attach = useContextStore((s) => s.attach);
  const { data: assets } = useAssetSearch({});
  const { data: strategies } = useStrategies();
  const [open, setOpen] = useState(false);
  return (
    <PopoverRoot open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <IconButton label="Attach context" icon={<Paperclip strokeWidth={1.5} />} size="sm" />
      </PopoverTrigger>
      <PopoverContent aria-label="Attach context" className="flex w-80 flex-col gap-3">
        <p className="text-14 font-medium">Attach context</p>
        <Button size="sm" className="justify-start" onClick={() => { attach({ kind: "portfolio", portfolioId: PORTFOLIO, label: "Sample portfolio" }); setOpen(false); }}>Sample portfolio</Button>
        <Combobox
          aria-label="Attach an asset"
          value={null}
          placeholder="Attach an asset"
          searchPlaceholder="Search assets"
          options={(assets?.items ?? []).map((a) => ({ value: a.id, label: a.name, hint: a.identifier.value }))}
          onValueChange={(v) => {
            const a = assets?.items.find((x) => x.id === v);
            if (a) attach({ kind: "asset", assetId: v as AssetId, label: a.name });
            setOpen(false);
          }}
        />
        <Combobox
          aria-label="Attach a strategy"
          value={null}
          placeholder="Attach a strategy"
          searchPlaceholder="Search strategies"
          options={(strategies ?? []).map((s) => ({ value: s.id, label: s.title }))}
          onValueChange={(v) => {
            const s = strategies?.find((x) => x.id === v);
            if (s) attach({ kind: "strategy", strategyId: v as StrategyId, label: s.title });
            setOpen(false);
          }}
        />
      </PopoverContent>
    </PopoverRoot>
  );
}

export function Composer({ onSend, streaming, onStop, autoFocus, placeholder = "Ask about an asset, your portfolio or a strategy" }: { onSend: (text: string) => void; streaming?: boolean; onStop?: () => void; autoFocus?: boolean; placeholder?: string }) {
  const [text, setText] = useState("");
  const { attached, detach } = useContextStore();
  const id = useId();
  const send = () => {
    const v = text.trim();
    if (!v || streaming) return;
    onSend(v);
    setText("");
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };
  return (
    <div className="flex flex-col gap-2 rounded-md border border-border-strong bg-surface-raised p-2 transition-state focus-within:border-accent">
      {attached.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-1 pt-1" aria-label="Attached context">
          {attached.map((c, i) => <ContextChip key={`${c.label}-${i}`} context={c} onRemove={() => detach(i)} />)}
        </div>
      )}
      <label htmlFor={id} className="sr-only">Message</label>
      <textarea
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKey}
        rows={2}
        autoFocus={autoFocus}
        placeholder={placeholder}
        className={cn("max-h-48 min-h-12 w-full resize-none bg-transparent px-2 py-1 text-14 leading-6 text-text-primary placeholder:text-text-muted focus-visible:outline-none")}
      />
      <div className="flex items-center justify-between gap-2">
        <AttachMenu />
        <div className="flex items-center gap-2">
          <span className="hidden text-12 text-text-muted sm:inline">Enter to send, Shift + Enter for a new line</span>
          {streaming ? (
            <Button size="sm" onClick={onStop}><Square strokeWidth={1.5} aria-hidden />Stop</Button>
          ) : (
            <Button size="sm" variant="primary" onClick={send} disabled={!text.trim()} aria-label="Send message"><ArrowUp strokeWidth={1.5} aria-hidden />Send</Button>
          )}
        </div>
      </div>
    </div>
  );
}
