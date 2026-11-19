/**
 * Data-access contracts (plan section 4). The UI depends ONLY on these interfaces.
 * Mock implementations live in ./mock; real API / Supabase implementations replace them
 * via RepositoryProvider without UI changes.
 */
import type {
  AIMessage,
  Alert,
  AlertId,
  Asset,
  AssetEvent,
  AssetId,
  AssetQuery,
  AssetRelationship,
  AssetSummary,
  AssistantStreamEvent,
  AuditEvent,
  AuditEventId,
  AuditFilter,
  AuthorizationProof,
  Comparison,
  ContextRef,
  DataFreshness,
  Exposure,
  ExposureDimension,
  FxRate,
  MemoryCategory,
  MemoryConsent,
  MemoryItem,
  MemoryItemId,
  MemoryOrigin,
  NewStatedMemoryItem,
  OnboardingState,
  Page,
  PageReq,
  Performance,
  Portfolio,
  PortfolioId,
  PortfolioRisk,
  PortfolioSummary,
  Position,
  Preferences,
  SeriesRange,
  Source,
  SourceId,
  Sourced,
  Strategy,
  StrategyEvent,
  StrategyId,
  StrategySpec,
  StrategySpecDraft,
  StrategySummary,
  Thread,
  ThreadId,
  ThreadSummary,
  TimeSeries,
  Transaction,
  User,
  UserTurn,
  ValidationResult,
  WatchItem,
} from "@/types";

export interface AssetRepository {
  search(q: AssetQuery): Promise<Page<AssetSummary>>;
  get(id: AssetId): Promise<Asset | null>;
  getMany(ids: AssetId[]): Promise<Asset[]>;
  getSeries(id: AssetId, range: SeriesRange): Promise<Sourced<TimeSeries>>;
  getRelationships(id: AssetId): Promise<AssetRelationship[]>;
  getEvents(id: AssetId, page?: PageReq): Promise<Page<AssetEvent>>;
  getBrief(id: AssetId): Promise<AIMessage>;
  compare(ids: AssetId[]): Promise<Comparison>;
}

export interface PortfolioRepository {
  list(): Promise<PortfolioSummary[]>;
  get(id: PortfolioId): Promise<Portfolio>;
  getPositions(id: PortfolioId): Promise<Position[]>;
  getExposure(id: PortfolioId, dim: ExposureDimension): Promise<Exposure>;
  getRisks(id: PortfolioId): Promise<PortfolioRisk[]>;
  getTransactions(id: PortfolioId, page?: PageReq): Promise<Page<Transaction>>;
  getFxRates(): Promise<FxRate[]>;
  getPerformance(id: PortfolioId, range: "1M" | "3M" | "1Y"): Promise<Performance>;
}

export interface WatchlistRepository {
  list(): Promise<AssetId[]>;
  add(id: AssetId): Promise<void>;
  remove(id: AssetId): Promise<void>;
}

export interface AssistantRepository {
  listThreads(): Promise<ThreadSummary[]>;
  getThread(id: ThreadId): Promise<Thread | null>;
  createThread(init?: { title?: string; context?: ContextRef[] }): Promise<ThreadSummary>;
  renameThread(id: ThreadId, title: string): Promise<void>;
  setPinned(id: ThreadId, pinned: boolean): Promise<void>;
  deleteThread(id: ThreadId): Promise<void>;
  /** Streams one answer. Never executes anything; prompt 5 yields a `handoff` event instead. */
  send(id: ThreadId, input: UserTurn, opts: { signal?: AbortSignal }): AsyncIterable<AssistantStreamEvent>;
}

export interface StrategyRepository {
  list(): Promise<StrategySummary[]>;
  get(id: StrategyId): Promise<Strategy | null>;
  parseIntent(text: string, context?: ContextRef[]): Promise<StrategySpecDraft>;
  saveDraft(draft: StrategySpecDraft): Promise<Strategy>;
  /** Allowed only in draft/validated; always returns the strategy to `draft` and clears authorization. */
  updateSpec(id: StrategyId, patch: Partial<StrategySpec>): Promise<Strategy>;
  validate(id: StrategyId): Promise<ValidationResult>;
  authorize(id: StrategyId, proof: AuthorizationProof): Promise<Strategy>;
  pause(id: StrategyId): Promise<Strategy>;
  resume(id: StrategyId): Promise<Strategy>;
  cancel(id: StrategyId, reason?: string): Promise<Strategy>;
  getEvents(id: StrategyId): Promise<StrategyEvent[]>;
  /** Runs one simulated price check. May move active → triggered → active/completed. Never executes. */
  runSimulatedCheck(id: StrategyId): Promise<Strategy>;
}

export interface MonitoringRepository {
  listWatchItems(): Promise<WatchItem[]>;
  listAlerts(page?: PageReq): Promise<Page<Alert>>;
  acknowledgeAlert(id: AlertId): Promise<void>;
  getFreshness(): Promise<DataFreshness>;
}

/** Append-only by design: no update or delete is exposed to the UI. */
export interface AuditRepository {
  list(filter?: AuditFilter, page?: PageReq): Promise<Page<AuditEvent>>;
  get(id: AuditEventId): Promise<AuditEvent | null>;
  exportCsv(filter?: AuditFilter): Promise<Blob>;
}

export interface MemoryRepository {
  list(filter?: { category?: MemoryCategory; origin?: MemoryOrigin; enabled?: boolean }): Promise<MemoryItem[]>;
  create(item: NewStatedMemoryItem): Promise<MemoryItem>;
  update(id: MemoryItemId, patch: { content: string }): Promise<MemoryItem>;
  setEnabled(id: MemoryItemId, enabled: boolean): Promise<MemoryItem>;
  delete(id: MemoryItemId): Promise<void>;
  getConsent(): Promise<MemoryConsent>;
  setConsent(patch: Partial<MemoryConsent>): Promise<MemoryConsent>;
  export(): Promise<Blob>;
}

export interface UserRepository {
  getCurrentUser(): Promise<User>;
  getPreferences(): Promise<Preferences>;
  updatePreferences(patch: Partial<Preferences>): Promise<Preferences>;
  getOnboarding(): Promise<OnboardingState>;
  saveOnboarding(patch: Partial<OnboardingState>): Promise<OnboardingState>;
}

export interface SourceRepository {
  list(): Promise<Source[]>;
  get(id: SourceId): Promise<Source | null>;
  getMany(ids: SourceId[]): Promise<Source[]>;
}

export interface Repositories {
  assets: AssetRepository;
  portfolio: PortfolioRepository;
  watchlist: WatchlistRepository;
  assistant: AssistantRepository;
  strategies: StrategyRepository;
  monitoring: MonitoringRepository;
  audit: AuditRepository;
  memory: MemoryRepository;
  user: UserRepository;
  sources: SourceRepository;
}
