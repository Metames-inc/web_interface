import { en, type Dictionary } from "./en";

/** MVP ships English only. Swap for a locale-aware loader when more languages are added. */
export function useT(): Dictionary {
  return en;
}
export const t: Dictionary = en;
export type { Dictionary };
