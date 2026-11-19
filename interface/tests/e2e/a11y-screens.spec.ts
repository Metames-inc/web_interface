import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

export const ROUTES = [
  { path: "/", name: "assistant-home" },
  { path: "/portfolio", name: "portfolio" },
  { path: "/explore", name: "explore" },
  { path: "/assets/eq_nvli", name: "asset-equity" },
  { path: "/assets/bd_gcc30", name: "asset-bond" },
  { path: "/assets/pc_tess", name: "asset-private" },
  { path: "/assets/re_mlp", name: "asset-real-estate" },
  { path: "/compare?ids=eq_nvli,eq_mrtg,eq_hldu", name: "compare" },
  { path: "/strategies", name: "strategies" },
  { path: "/strategies/new", name: "strategy-new" },
  { path: "/strategies/st_nvli_band", name: "strategy-active" },
  { path: "/strategies/st_semk_draft", name: "strategy-draft" },
  { path: "/monitoring", name: "monitoring" },
  { path: "/activity", name: "activity" },
  { path: "/memory", name: "memory" },
  { path: "/settings/general", name: "settings-general" },
  { path: "/settings/notifications", name: "settings-notifications" },
  { path: "/settings/privacy", name: "settings-privacy" },
  { path: "/settings/verification", name: "settings-verification" },
  { path: "/settings/banking", name: "settings-banking" },
  { path: "/settings/tax", name: "settings-tax" },
  { path: "/settings/billing", name: "settings-billing" },
  { path: "/listings", name: "listings" },
  { path: "/listings/new", name: "listing-new" },
  { path: "/listings/ls_1", name: "listing-detail" },
  { path: "/onboarding", name: "onboarding" },
  { path: "/design-system", name: "design-system" },
];
const SCREENS = resolve(__dirname, "../../../docs/screens");
mkdirSync(SCREENS, { recursive: true });

for (const route of ROUTES) {
  for (const theme of ["dark", "light"] as const) {
    for (const w of [1440, 390]) {
      test(`${route.name} ${theme} ${w}`, async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem("assetsai-ui", JSON.stringify({ state: { theme: t, density: "comfortable" }, version: 0 })), theme);
        await page.setViewportSize({ width: w, height: w > 500 ? 900 : 844 });
        await page.goto(route.path);
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(400);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, "no horizontal page scroll").toBeLessThanOrEqual(1);
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        expect(blocking.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
        await page.screenshot({ path: `${SCREENS}/${route.name}--${theme}--${w}.png`, fullPage: route.name !== "design-system" });
      });
    }
  }
}
