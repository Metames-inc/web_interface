import type { Repositories } from "../repositories";
import { createAssetRepository } from "./repos/assets";
import { createAssistantRepository } from "./repos/assistant";
import {
  createAuditRepository,
  createMemoryRepository,
  createMonitoringRepository,
  createSourceRepository,
  createUserRepository,
  createWatchlistRepository,
} from "./repos/misc";
import { createPortfolioRepository } from "./repos/portfolio";
import { createStrategyRepository } from "./repos/strategies";
import { createBankingRepository, createBillingRepository, createComplianceRepository, createListingRepository, createTradingRepository } from "./repos/account";

export function createMockRepositories(): Repositories {
  return {
    assets: createAssetRepository(),
    portfolio: createPortfolioRepository(),
    watchlist: createWatchlistRepository(),
    assistant: createAssistantRepository(),
    strategies: createStrategyRepository(),
    monitoring: createMonitoringRepository(),
    audit: createAuditRepository(),
    memory: createMemoryRepository(),
    user: createUserRepository(),
    sources: createSourceRepository(),
    compliance: createComplianceRepository(),
    trading: createTradingRepository(),
    banking: createBankingRepository(),
    listings: createListingRepository(),
    billing: createBillingRepository(),
  };
}
