"use client";

import {
  BookMarked, Building2, Columns3, Compass, LogIn, MessageSquare, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Pencil, PieChart,
  CreditCard, Pin, PinOff, Plus, Radar, ScrollText, Settings, ShieldCheck, Trash2, Workflow,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Logo, LogoMark } from "@/components/brand/logo";
import { Button, IconButton } from "@/components/ui/button";
import { DialogContent, DialogRoot } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MenuContent, MenuItem, MenuLabel, MenuRoot, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Tooltip } from "@/components/ui/tooltip";
import { QuickAsk } from "./quick-ask";
import { keys, useThreads, useUser } from "@/lib/data/hooks";
import { useRepositories } from "@/lib/data/provider";
import { t } from "@/lib/i18n";
import { AppLink, useAppPathname, useAppRouter, useIsActive } from "@/lib/nav";
import { cn } from "@/lib/utils/cn";
import type { ThreadSummary } from "@/types";

export const NAV: { href: string; label: string; icon: ReactNode }[] = [
  { href: "/", label: t.nav.assistant, icon: <MessageSquare strokeWidth={1.5} /> },
  { href: "/portfolio", label: t.nav.portfolio, icon: <PieChart strokeWidth={1.5} /> },
  { href: "/explore", label: t.nav.explore, icon: <Compass strokeWidth={1.5} /> },
  { href: "/compare", label: t.nav.compare, icon: <Columns3 strokeWidth={1.5} /> },
  { href: "/strategies", label: t.nav.strategies, icon: <Workflow strokeWidth={1.5} /> },
  { href: "/listings", label: "Listings", icon: <Building2 strokeWidth={1.5} /> },
  { href: "/monitoring", label: t.nav.monitoring, icon: <Radar strokeWidth={1.5} /> },
  { href: "/activity", label: t.nav.activity, icon: <ScrollText strokeWidth={1.5} /> },
  { href: "/memory", label: t.nav.memory, icon: <BookMarked strokeWidth={1.5} /> },
];

function NavItem({ href, label, icon, collapsed, onNavigate }: { href: string; label: string; icon: ReactNode; collapsed: boolean; onNavigate?: () => void }) {
  const active = useIsActive(href);
  const link = (
    <AppLink
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-(--control-h) items-center gap-2.5 rounded-sm px-2.5 text-14 transition-state [&_svg]:size-4 [&_svg]:shrink-0",
        active ? "bg-accent-subtle font-medium text-text-primary [&_svg]:text-accent-text" : "text-text-secondary hover:bg-surface-hover hover:text-text-primary",
        collapsed && "justify-center px-0",
      )}
    >
      {icon}
      {collapsed ? <span className="sr-only">{label}</span> : <span className="truncate">{label}</span>}
    </AppLink>
  );
  return collapsed ? <Tooltip content={label} side="right">{link}</Tooltip> : link;
}

function ThreadRow({ thread, onNavigate }: { thread: ThreadSummary; onNavigate?: () => void }) {
  const pathname = useAppPathname();
  const r = useRepositories();
  const qc = useQueryClient();
  const router = useAppRouter();
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [title, setTitle] = useState(thread.title);
  const href = `/assistant/${thread.id}`;
  const active = pathname === href;
  const refresh = () => qc.invalidateQueries({ queryKey: keys.threads });
  return (
    <li className="group relative">
      <AppLink
        href={href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn("flex h-8 items-center gap-2 rounded-sm pr-8 pl-2.5 text-13", active ? "bg-surface-hover text-text-primary" : "text-text-secondary hover:bg-surface-hover hover:text-text-primary")}
      >
        {thread.pinned && <Pin className="size-3 shrink-0 text-text-muted" strokeWidth={1.5} aria-label="Pinned" />}
        <span className="truncate">{thread.title}</span>
      </AppLink>
      <MenuRoot>
        <MenuTrigger asChild>
          <button
            type="button"
            aria-label={`Thread options: ${thread.title}`}
            className="absolute top-1 right-1 grid size-6 place-items-center rounded-sm text-text-muted opacity-100 hover:bg-surface-raised hover:text-text-primary focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 data-[state=open]:opacity-100"
          >
            <MoreHorizontal className="size-4" strokeWidth={1.5} aria-hidden />
          </button>
        </MenuTrigger>
        <MenuContent align="start">
          <MenuItem icon={<Pencil strokeWidth={1.5} />} onSelect={() => setRenaming(true)}>Rename</MenuItem>
          <MenuItem icon={thread.pinned ? <PinOff strokeWidth={1.5} /> : <Pin strokeWidth={1.5} />} onSelect={async () => { await r.assistant.setPinned(thread.id, !thread.pinned); refresh(); }}>
            {thread.pinned ? "Unpin" : "Pin"}
          </MenuItem>
          <MenuSeparator />
          <MenuItem destructive icon={<Trash2 strokeWidth={1.5} />} onSelect={() => setDeleting(true)}>Delete</MenuItem>
        </MenuContent>
      </MenuRoot>
      <DialogRoot open={renaming} onOpenChange={setRenaming}>
        <DialogContent
          title="Rename thread"
          footer={
            <>
              <Button variant="ghost" onClick={() => setRenaming(false)}>Cancel</Button>
              <Button variant="primary" onClick={async () => { await r.assistant.renameThread(thread.id, title.trim() || thread.title); setRenaming(false); refresh(); qc.invalidateQueries({ queryKey: keys.thread(thread.id) }); }}>Save</Button>
            </>
          }
        >
          <Input aria-label="Thread name" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        </DialogContent>
      </DialogRoot>
      <DialogRoot open={deleting} onOpenChange={setDeleting}>
        <DialogContent
          title="Delete thread"
          description={`"${thread.title}" and its answers will be removed. Audit log entries are kept.`}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDeleting(false)}>Cancel</Button>
              <Button variant="destructive" onClick={async () => { await r.assistant.deleteThread(thread.id); setDeleting(false); await refresh(); if (active) router.push("/"); }}>Delete</Button>
            </>
          }
        />
      </DialogRoot>
    </li>
  );
}

export function SidebarContent({ collapsed, onToggle, onNavigate }: { collapsed: boolean; onToggle?: () => void; onNavigate?: () => void }) {
  const { data: threads } = useThreads();
  const { data: user } = useUser();
  const router = useAppRouter();
  const pinned = threads?.filter((x) => x.pinned) ?? [];
  const recent = threads?.filter((x) => !x.pinned) ?? [];
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-14 shrink-0 items-center gap-2 px-3", collapsed ? "justify-center" : "justify-between")}>
        <AppLink href="/" onClick={onNavigate} className="rounded-sm" aria-label="AssetsAI home">
          {collapsed ? <LogoMark /> : <Logo />}
        </AppLink>
        {onToggle && !collapsed && <IconButton label="Collapse sidebar" icon={<PanelLeftClose strokeWidth={1.5} />} size="sm" onClick={onToggle} />}
      </div>
      {onToggle && collapsed && (
        <div className="flex justify-center pb-1">
          <IconButton label="Expand sidebar" icon={<PanelLeftOpen strokeWidth={1.5} />} size="sm" onClick={onToggle} />
        </div>
      )}

      <div className="px-3 pb-2">
        {collapsed ? (
          <Tooltip content="New thread" side="right">
            <Button aria-label="New thread" className="w-full px-0" onClick={() => { onNavigate?.(); router.push("/"); }}>
              <Plus strokeWidth={1.5} aria-hidden />
            </Button>
          </Tooltip>
        ) : (
          <Button className="w-full justify-start" onClick={() => { onNavigate?.(); router.push("/"); }}>
            <Plus strokeWidth={1.5} aria-hidden />
            New thread
          </Button>
        )}
      </div>

      {!collapsed && (
        <div className="px-3 pb-3">
          <QuickAsk {...(onNavigate ? { onSent: onNavigate } : {})} />
        </div>
      )}

      <nav aria-label="Main" className="px-3">
        <ul className="flex flex-col gap-0.5">
          {NAV.map((n) => (
            <li key={n.href}>
              <NavItem {...n} collapsed={collapsed} {...(onNavigate ? { onNavigate } : {})} />
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto px-3">
        {!collapsed && (
          <div className="flex flex-col gap-3">
            {pinned.length > 0 && (
              <section aria-label="Pinned threads">
                <h2 className="px-2.5 pb-1 text-12 font-medium text-text-muted">Pinned</h2>
                <ul className="flex flex-col gap-0.5">{pinned.map((x) => <ThreadRow key={x.id} thread={x} {...(onNavigate ? { onNavigate } : {})} />)}</ul>
              </section>
            )}
            <section aria-label="Recent threads">
              <h2 className="px-2.5 pb-1 text-12 font-medium text-text-muted">Recent</h2>
              {recent.length ? (
                <ul className="flex flex-col gap-0.5">{recent.map((x) => <ThreadRow key={x.id} thread={x} {...(onNavigate ? { onNavigate } : {})} />)}</ul>
              ) : (
                <p className="px-2.5 text-12 text-text-muted">No threads yet.</p>
              )}
            </section>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-0.5 border-t border-border p-3">
        {/* Settings live in the account menu only (D35). */}
        <MenuRoot>
          <MenuTrigger asChild>
            <button type="button" className={cn("flex h-10 items-center gap-2.5 rounded-sm px-2 text-left hover:bg-surface-hover", collapsed && "justify-center px-0")}>
              <span className="sr-only">Account menu: </span>
              <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full border border-border-strong text-12 font-medium text-text-primary">{user?.initials ?? "··"}</span>
              {collapsed && <span className="sr-only">{user?.displayName ?? "Account"}</span>}
              {!collapsed && (
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-13 text-text-primary">{user?.displayName ?? "Loading"}</span>
                  <span className="text-12 text-text-muted">Simulated account</span>
                </span>
              )}
            </button>
          </MenuTrigger>
          <MenuContent align="start" side="top">
            <MenuLabel>Demo user · sample data</MenuLabel>
            <MenuItem icon={<Settings strokeWidth={1.5} />} onSelect={() => { onNavigate?.(); router.push("/settings/general"); }}>Settings</MenuItem>
            <MenuItem icon={<ShieldCheck strokeWidth={1.5} />} onSelect={() => { onNavigate?.(); router.push("/settings/verification"); }}>Verification</MenuItem>
            <MenuItem icon={<CreditCard strokeWidth={1.5} />} onSelect={() => { onNavigate?.(); router.push("/settings/billing"); }}>Billing</MenuItem>
            <MenuSeparator />
            <MenuItem icon={<LogIn strokeWidth={1.5} />} onSelect={() => { onNavigate?.(); router.push("/onboarding"); }}>Restart onboarding</MenuItem>
          </MenuContent>
        </MenuRoot>
      </div>
    </div>
  );
}
