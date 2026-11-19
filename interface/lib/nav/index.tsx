"use client";

/**
 * Navigation abstraction. In the normal app it delegates to the Next.js router.
 * In the static preview build (NEXT_PUBLIC_PREVIEW_SPA=1) the whole app runs as one page
 * and routes live in location.hash, because the preview host's base path is unknown (D18).
 */
import NextLink from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { forwardRef, useCallback, useEffect, useMemo, useSyncExternalStore, type AnchorHTMLAttributes, type ReactNode } from "react";

export const IS_PREVIEW = process.env.NEXT_PUBLIC_PREVIEW_SPA === "1";

/* ---------------- hash router (preview) ---------------- */

function readHash(): string {
  if (typeof window === "undefined") return "/";
  const h = window.location.hash.replace(/^#/, "");
  return h.startsWith("/") ? h : "/";
}
const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("hashchange", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("hashchange", cb);
  };
}
function hashPush(href: string, replace = false) {
  const url = `#${href}`;
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
  listeners.forEach((l) => l());
  window.scrollTo(0, 0);
}
function useHashLocation(): string {
  return useSyncExternalStore(subscribe, readHash, () => "/");
}

function split(full: string): { pathname: string; search: URLSearchParams } {
  const [p, q] = full.split("?");
  return { pathname: p || "/", search: new URLSearchParams(q ?? "") };
}

/* ---------------- public API ---------------- */

export function useAppPathname(): string {
  const hash = IS_PREVIEW ? useHashLocation() : null; // eslint-disable-line react-hooks/rules-of-hooks
  const next = IS_PREVIEW ? null : usePathname(); // eslint-disable-line react-hooks/rules-of-hooks
  return IS_PREVIEW ? split(hash!).pathname : (next ?? "/");
}

/** Must be used under <Suspense> in the Next build (useSearchParams). */
export function useAppSearchParams(): URLSearchParams {
  const hash = IS_PREVIEW ? useHashLocation() : null; // eslint-disable-line react-hooks/rules-of-hooks
  const next = IS_PREVIEW ? null : useSearchParams(); // eslint-disable-line react-hooks/rules-of-hooks
  return useMemo(() => (IS_PREVIEW ? split(hash!).search : new URLSearchParams(next?.toString() ?? "")), [hash, next]);
}

export function useAppRouter() {
  const router = IS_PREVIEW ? null : useRouter(); // eslint-disable-line react-hooks/rules-of-hooks
  return useMemo(
    () => ({
      push: (href: string) => (IS_PREVIEW ? hashPush(href) : router!.push(href)),
      replace: (href: string) => (IS_PREVIEW ? hashPush(href, true) : router!.replace(href)),
      back: () => window.history.back(),
    }),
    [router],
  );
}

type AppLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string; children: ReactNode };

export const AppLink = forwardRef<HTMLAnchorElement, AppLinkProps>(function AppLink({ href, onClick, ...rest }, ref) {
  const handle = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      onClick?.(e);
      if (!IS_PREVIEW || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      hashPush(href);
    },
    [href, onClick],
  );
  if (IS_PREVIEW) return <a ref={ref} href={`#${href}`} onClick={handle} {...rest} />;
  return <NextLink ref={ref} href={href} {...(onClick ? { onClick } : {})} {...(rest as Record<string, unknown>)} />;
});

/** True when `href` is the current section (prefix match, "/" only exact). */
export function useIsActive(href: string): boolean {
  const p = useAppPathname();
  return href === "/" ? p === "/" || p.startsWith("/assistant") : p === href || p.startsWith(`${href}/`);
}

/** Scroll to top on route change in preview mode. */
export function useResetScrollOnRoute() {
  const p = useAppPathname();
  useEffect(() => {
    if (IS_PREVIEW) window.scrollTo(0, 0);
  }, [p]);
}
