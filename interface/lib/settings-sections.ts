/** Settings section ids, importable from server components (static params). */
export const SETTINGS_SECTION_IDS = ["general", "notifications", "privacy", "verification", "banking", "tax", "billing"] as const;
export type SettingsSectionId = (typeof SETTINGS_SECTION_IDS)[number];
