"use client";

/** TanStack Query hooks over the repositories. Keys are centralised in `keys` for invalidation. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AssetId, AssetQuery, AuditFilter, ExposureDimension, PortfolioId, StrategyId, ThreadId } from "@/types";
import { useRepositories } from "./provider";

export const PORTFOLIO = "pf_sample" as PortfolioId;

export const keys = {
  threads: ["threads"] as const,
  thread: (id: ThreadId) => ["thread", id] as const,
  portfolio: ["portfolio"] as const,
  positions: ["positions"] as const,
  exposure: (d: ExposureDimension) => ["exposure", d] as const,
  risks: ["risks"] as const,
  performance: (r: string) => ["performance", r] as const,
  asset: (id: AssetId) => ["asset", id] as const,
  assets: (ids: AssetId[]) => ["assets", ids.join(",")] as const,
  search: (q: AssetQuery) => ["search", JSON.stringify(q)] as const,
  series: (id: AssetId, r: string) => ["series", id, r] as const,
  rel: (id: AssetId) => ["rel", id] as const,
  events: (id: AssetId) => ["events", id] as const,
  brief: (id: AssetId) => ["brief", id] as const,
  compare: (ids: AssetId[]) => ["compare", ids.join(",")] as const,
  watchlist: ["watchlist"] as const,
  strategies: ["strategies"] as const,
  strategy: (id: StrategyId) => ["strategy", id] as const,
  strategyEvents: (id: StrategyId) => ["strategy-events", id] as const,
  watchItems: ["watch-items"] as const,
  alerts: ["alerts"] as const,
  freshness: ["freshness"] as const,
  audit: (f: AuditFilter) => ["audit", JSON.stringify(f)] as const,
  memory: ["memory"] as const,
  consent: ["consent"] as const,
  user: ["user"] as const,
  prefs: ["prefs"] as const,
  onboarding: ["onboarding"] as const,
  kyc: ["kyc"] as const,
  passport: (id: AssetId) => ["passport", id] as const,
  orders: ["orders"] as const,
  balance: ["balance"] as const,
  bankAccounts: ["bank-accounts"] as const,
  approvedBanks: ["approved-banks"] as const,
  withdrawals: ["withdrawals"] as const,
  listings: ["listings"] as const,
  listing: (id: string) => ["listing", id] as const,
  billing: ["billing"] as const,
  plans: ["plans"] as const,
};

export function useThreads() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.threads, queryFn: () => r.assistant.listThreads() });
}
export function useThread(id: ThreadId) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.thread(id), queryFn: () => r.assistant.getThread(id) });
}
export function usePortfolio() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.portfolio, queryFn: () => r.portfolio.get(PORTFOLIO) });
}
export function usePositions() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.positions, queryFn: () => r.portfolio.getPositions(PORTFOLIO) });
}
export function useExposure(d: ExposureDimension) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.exposure(d), queryFn: () => r.portfolio.getExposure(PORTFOLIO, d) });
}
export function useRisks() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.risks, queryFn: () => r.portfolio.getRisks(PORTFOLIO) });
}
export function usePerformance(range: "1M" | "3M" | "1Y") {
  const r = useRepositories();
  return useQuery({ queryKey: keys.performance(range), queryFn: () => r.portfolio.getPerformance(PORTFOLIO, range) });
}
export function useAsset(id: AssetId) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.asset(id), queryFn: () => r.assets.get(id) });
}
export function useAssets(ids: AssetId[]) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.assets(ids), queryFn: () => r.assets.getMany(ids), enabled: ids.length > 0 });
}
export function useAssetSearch(q: AssetQuery) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.search(q), queryFn: () => r.assets.search(q) });
}
export function useSeries(id: AssetId, range: "1M" | "3M" | "1Y") {
  const r = useRepositories();
  return useQuery({ queryKey: keys.series(id, range), queryFn: () => r.assets.getSeries(id, range) });
}
export function useRelationships(id: AssetId) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.rel(id), queryFn: () => r.assets.getRelationships(id) });
}
export function useAssetEvents(id: AssetId) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.events(id), queryFn: () => r.assets.getEvents(id) });
}
export function useBrief(id: AssetId) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.brief(id), queryFn: () => r.assets.getBrief(id) });
}
export function useComparison(ids: AssetId[]) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.compare(ids), queryFn: () => r.assets.compare(ids), enabled: ids.length >= 2 });
}
export function useWatchlist() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.watchlist, queryFn: () => r.watchlist.list() });
}
export function useToggleWatchlist() {
  const r = useRepositories();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, on }: { id: AssetId; on: boolean }) => (on ? r.watchlist.add(id) : r.watchlist.remove(id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.watchlist }),
  });
}
export function useStrategies() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.strategies, queryFn: () => r.strategies.list() });
}
export function useStrategy(id: StrategyId) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.strategy(id), queryFn: () => r.strategies.get(id) });
}
export function useStrategyEvents(id: StrategyId) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.strategyEvents(id), queryFn: () => r.strategies.getEvents(id) });
}
export function useWatchItems() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.watchItems, queryFn: () => r.monitoring.listWatchItems() });
}
export function useAlerts() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.alerts, queryFn: () => r.monitoring.listAlerts() });
}
export function useFreshness() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.freshness, queryFn: () => r.monitoring.getFreshness() });
}
export function useAudit(f: AuditFilter) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.audit(f), queryFn: () => r.audit.list(f) });
}
export function useMemory() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.memory, queryFn: () => r.memory.list() });
}
export function useConsent() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.consent, queryFn: () => r.memory.getConsent() });
}
export function useUser() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.user, queryFn: () => r.user.getCurrentUser() });
}
export function usePrefs() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.prefs, queryFn: () => r.user.getPreferences() });
}
export function useOnboarding() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.onboarding, queryFn: () => r.user.getOnboarding() });
}

/** Invalidate everything that a strategy transition can affect. */
export function useInvalidateStrategy() {
  const qc = useQueryClient();
  return (id: StrategyId) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: keys.strategy(id) }),
      qc.invalidateQueries({ queryKey: keys.strategyEvents(id) }),
      qc.invalidateQueries({ queryKey: keys.strategies }),
      qc.invalidateQueries({ queryKey: ["audit"] }),
      qc.invalidateQueries({ queryKey: keys.watchItems }),
    ]);
}

export function useKyc() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.kyc, queryFn: () => r.compliance.getProfile() });
}
export function usePassport(id: AssetId) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.passport(id), queryFn: () => r.assets.getPassport(id) });
}
export function useOrders() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.orders, queryFn: () => r.trading.listOrders() });
}
export function useBalance() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.balance, queryFn: () => r.banking.getBalance() });
}
export function useBankAccounts() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.bankAccounts, queryFn: () => r.banking.listAccounts() });
}
export function useApprovedBanks() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.approvedBanks, queryFn: () => r.banking.listApprovedBanks(), staleTime: Infinity });
}
export function useWithdrawals() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.withdrawals, queryFn: () => r.banking.listWithdrawals() });
}
export function useListings() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.listings, queryFn: () => r.listings.listMine() });
}
export function useListing(id: string) {
  const r = useRepositories();
  return useQuery({ queryKey: keys.listing(id), queryFn: () => r.listings.get(id) });
}
export function useBilling() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.billing, queryFn: () => r.billing.get() });
}
export function usePlans() {
  const r = useRepositories();
  return useQuery({ queryKey: keys.plans, queryFn: () => r.billing.plans(), staleTime: Infinity });
}

/** After any money-moving or compliance change, refresh everything that can show it. */
export function useInvalidateAccount() {
  const qc = useQueryClient();
  return () =>
    Promise.all(
      [keys.kyc, keys.orders, keys.balance, keys.bankAccounts, keys.withdrawals, keys.listings, keys.billing, keys.portfolio, keys.positions, keys.user, ["audit"], ["exposure"], ["search"], ["passport"], ["listing"], ["asset"], ["quote"], ["withdraw-elig"], ["withdraw-preview"]].map((k) =>
        qc.invalidateQueries({ queryKey: k }),
      ),
    );
}
