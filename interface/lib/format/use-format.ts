"use client";

import { MOCK_NOW } from "@/lib/data/mock/clock";
import { useUiStore } from "@/stores/ui.store";

/** Locale + time zone from settings; `now` from the data layer's clock (mock: fixed). */
export function useFormatPrefs() {
  const locale = useUiStore((s) => s.locale);
  const timeZone = useUiStore((s) => s.timeZone);
  return { locale, timeZone, now: MOCK_NOW };
}
