/**
 * Parameters for static generation (used by the static preview export).
 * Fixture ids plus a pre-allocated range for items created at runtime (st_new_N, th_new_N),
 * so client-side navigation to new items works without a server.
 */
import { assets } from "./data/mock/fixtures/assets";
import { strategies } from "./data/mock/fixtures/strategies";

const range = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);

export const staticAssetIds = () => assets.map((a) => a.id as string);
export const staticStrategyIds = () => [...strategies.map((s) => s.id as string), ...range("st_new_", 30)];
export const staticThreadIds = () => ["th_risks", "th_compare", "th_div", ...range("th_new_", 50)];
