"use client";

import { Menu, Moon, PanelRightClose, PanelRightOpen, Search, Sun } from "lucide-react";
import { Dialog as D } from "radix-ui";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { AsOf, SourceChip } from "@/components/domain/provenance";
import { ContextChip, SimulationBadge } from "@/components/domain/tags";
import { Badge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/button";
import { CommandBar } from "@/components/ui/command-bar";
import { SheetContent } from "@/components/ui/dialog";
import { PopoverContent, PopoverRoot, PopoverTrigger } from "@/components/ui/popover";
import { useStartThread } from "@/features/assistant/use-start-thread";
import { useFreshness, useMemory } from "@/lib/data/hooks";
import { formatAsOf } from "@/lib/format";
import { useFormatPrefs } from "@/lib/format/use-format";
import { useAppRouter, useResetScrollOnRoute } from "@/lib/nav";
import { cn } from "@/lib/utils/cn";
import { useContextStore } from "@/stores/context.store";
import { useUiStore } from "@/stores/ui.store";
import { NAV, SidebarContent } from "./sidebar";

const FEED_LABEL = { market: "Market prices", fundamentals: "Fundamentals", news: "News", valuations: "Valuations" } as const;

function FreshnessIndicator() {
  const { data } = useFreshness();
  const { now, locale, timeZone } = useFormatPrefs();
  if (!data) return null;
  const rows = data.feeds.map((f) => ({ ...f, fmt: formatAsOf(f.lastUpdatedAt, { now, locale, timeZone, staleAfterMinutes: f.staleAfterMinutes }) }));
  const stale = rows.filter((r) => r.fmt.isStale).length;
  const market = rows.find((r) => r.feed === "market")!;
  return (
    <PopoverRoot>
      <PopoverTrigger asChild>
        <button type="button" className="hidden h-8 items-center gap-2 rounded-sm px-2 text-12 text-text-secondary hover:bg-surface-hover hover:text-text-primary md:inline-flex">
          <span aria-hidden className={cn("size-1.5 rounded-full", stale ? "bg-warning" : "bg-positive")} />
          <span>Data {market.fmt.relative}</span>
          {stale > 0 && <Badge tone="warning">{stale} stale</Badge>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label="Data freshness">
        <p className="mb-2 text-14 font-medium">Data freshness</p>
        <ul className="flex flex-col gap-2">
          {rows.map((r) => (
            <li key={r.feed} className="flex items-center justify-between gap-3 text-13">
              <span className="text-text-secondary">{FEED_LABEL[r.feed]}</span>
              <AsOf asOf={r.lastUpdatedAt} staleAfterMinutes={r.staleAfterMinutes} />
            </li>
          ))}
        </ul>
        <p className="mt-3 text-12 text-text-muted">All feeds are sample data. Prices are not live.</p>
      </PopoverContent>
    </PopoverRoot>
  );
}

function ContextPanelBody() {
  const { view, attached, detach, lastUsed } = useContextStore();
  const { data: memory } = useMemory();
  const usedMemory = lastUsed ? (memory ?? []).filter((m) => lastUsed.memoryItemIds.includes(m.id)) : [];
  return (
    <div className="flex flex-col gap-5 text-13">
      <section aria-labelledby="ctx-view">
        <h3 id="ctx-view" className="mb-1.5 text-12 font-medium tracking-wide text-text-muted uppercase">Current view</h3>
        {view ? <ContextChip context={view} /> : <p className="text-text-muted">Nothing selected.</p>}
      </section>
      <section aria-labelledby="ctx-att">
        <h3 id="ctx-att" className="mb-1.5 text-12 font-medium tracking-wide text-text-muted uppercase">Attached to next prompt</h3>
        {attached.length ? (
          <div className="flex flex-wrap gap-1.5">{attached.map((c, i) => <ContextChip key={`${c.label}-${i}`} context={c} onRemove={() => detach(i)} />)}</div>
        ) : (
          <p className="text-text-muted">Use “Ask about this” on any module to attach it.</p>
        )}
      </section>
      <section aria-labelledby="ctx-src">
        <h3 id="ctx-src" className="mb-1.5 text-12 font-medium tracking-wide text-text-muted uppercase">Sources in last answer</h3>
        {lastUsed?.sourceIds.length ? <div className="flex flex-wrap gap-1.5">{lastUsed.sourceIds.map((s) => <SourceChip key={s} sourceId={s} />)}</div> : <p className="text-text-muted">No answer yet in this session.</p>}
      </section>
      <section aria-labelledby="ctx-mem">
        <h3 id="ctx-mem" className="mb-1.5 text-12 font-medium tracking-wide text-text-muted uppercase">Capital Memory in use</h3>
        {usedMemory.length ? (
          <ul className="flex flex-col gap-1.5">
            {usedMemory.map((m) => (
              <li key={m.id} className="rounded-sm border border-border px-2 py-1.5 text-text-secondary">{m.content}</li>
            ))}
          </ul>
        ) : (
          <p className="text-text-muted">None used.</p>
        )}
        {lastUsed?.portfolio && <p className="mt-2 text-12 text-text-muted">Portfolio data: {lastUsed.portfolio.fields.join(", ")}.</p>}
      </section>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  useResetScrollOnRoute();
  const { railCollapsed, setRailCollapsed, contextPanelOpen, setContextPanelOpen, theme, toggleTheme } = useUiStore();
  // False during SSR and the first client render, so persisted UI state never causes a hydration mismatch.
  const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [mobileNav, setMobileNav] = useState(false);
  const [mobileCtx, setMobileCtx] = useState(false);
  const [cmd, setCmd] = useState(false);
  const router = useAppRouter();
  const startThread = useStartThread();
  const { view, attached } = useContextStore();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmd((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const collapsed = hydrated && railCollapsed;
  const panelOpen = !hydrated || contextPanelOpen;
  const ctxForPrompt = [...(view && view.kind !== "view" ? [view] : []), ...attached];

  return (
    <div className="flex min-h-dvh bg-bg">
      {/* Left sidebar (desktop) */}
      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 border-r border-border bg-surface transition-[width] duration-200 lg:block", collapsed ? "w-16" : "w-64")} aria-label="Sidebar">
        <SidebarContent collapsed={collapsed} onToggle={() => setRailCollapsed(!railCollapsed)} />
      </aside>

      {/* Mobile sidebar */}
      <D.Root open={mobileNav} onOpenChange={setMobileNav}>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-40 bg-overlay lg:hidden" />
          <D.Content className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-border-strong bg-surface lg:hidden" aria-describedby={undefined}>
            <D.Title className="sr-only">Navigation</D.Title>
            <SidebarContent collapsed={false} onNavigate={() => setMobileNav(false)} />
          </D.Content>
        </D.Portal>
      </D.Root>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-bg px-3 md:px-4">
          <IconButton label="Open navigation" icon={<Menu strokeWidth={1.5} />} className="lg:hidden" onClick={() => setMobileNav(true)} />
          <button
            type="button"
            onClick={() => setCmd(true)}
            className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-sm border border-border-strong bg-surface px-3 text-left text-14 text-text-muted transition-state hover:border-text-secondary md:max-w-md"
          >
            <Search className="size-4 shrink-0" strokeWidth={1.5} aria-hidden />
            <span className="truncate">Ask about any asset, or jump to a page</span>
            <kbd className="ml-auto hidden font-mono text-12 sm:inline">⌘K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <FreshnessIndicator />
            <SimulationBadge className="hidden sm:inline-flex" />
            <IconButton label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} icon={hydrated && theme === "light" ? <Moon strokeWidth={1.5} /> : <Sun strokeWidth={1.5} />} onClick={toggleTheme} />
            <IconButton
              label={panelOpen ? "Hide context panel" : "Show context panel"}
              icon={panelOpen ? <PanelRightClose strokeWidth={1.5} /> : <PanelRightOpen strokeWidth={1.5} />}
              className="hidden xl:inline-flex"
              aria-pressed={panelOpen}
              onClick={() => setContextPanelOpen(!contextPanelOpen)}
            />
            <IconButton label="Show context" icon={<PanelRightOpen strokeWidth={1.5} />} className="xl:hidden" onClick={() => setMobileCtx(true)} />
          </div>
        </header>
        <div className="flex sm:hidden justify-center border-b border-border py-1.5"><SimulationBadge /></div>

        <div className="flex min-w-0 flex-1">
          <main id="main" className="min-w-0 flex-1">
            {children}
          </main>
          {panelOpen && (
            <aside aria-label="Assistant context" className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-72 shrink-0 overflow-y-auto border-l border-border bg-surface p-4 xl:block">
              <h2 className="mb-4 text-14 font-semibold text-text-primary">What the assistant sees</h2>
              <ContextPanelBody />
            </aside>
          )}
        </div>
      </div>

      <D.Root open={mobileCtx} onOpenChange={setMobileCtx}>
        <SheetContent title="What the assistant sees">
          <ContextPanelBody />
        </SheetContent>
      </D.Root>

      <CommandBar
        open={cmd}
        onOpenChange={setCmd}
        {...(ctxForPrompt.length ? { contextLabel: ctxForPrompt.map((c) => c.label).join(", ") } : {})}
        onAsk={(text) => void startThread(text, ctxForPrompt)}
        items={[
          ...NAV.map((n) => ({ id: `nav-${n.href}`, group: "Go to", label: n.label, icon: n.icon, onSelect: () => router.push(n.href) })),
          { id: "nav-settings", group: "Go to", label: "Settings", onSelect: () => router.push("/settings/general") },
          { id: "nav-verification", group: "Go to", label: "Verification", onSelect: () => router.push("/settings/verification") },
          { id: "new-strategy", group: "Actions", label: "Draft a simulated strategy", onSelect: () => router.push("/strategies/new") },
          { id: "onboarding", group: "Actions", label: "Restart onboarding", onSelect: () => router.push("/onboarding") },
        ]}
      />
    </div>
  );
}
