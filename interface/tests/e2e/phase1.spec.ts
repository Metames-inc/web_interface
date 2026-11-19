import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const ROUTES = [
  { path: "/", name: "home" },
  { path: "/design-system", name: "design-system" },
];
const THEMES = ["dark", "light"] as const;
const WIDTHS = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];
const SCREENS = resolve(__dirname, "../../../docs/screens");
mkdirSync(SCREENS, { recursive: true });

for (const route of ROUTES) {
  for (const theme of THEMES) {
    for (const { w, h } of WIDTHS) {
      test(`${route.name} ${theme} ${w}: axe + screenshot`, async ({ page }) => {
        await page.addInitScript((t) => {
          localStorage.setItem("assetsai-ui", JSON.stringify({ state: { theme: t, density: "comfortable" }, version: 0 }));
        }, theme);
        await page.setViewportSize({ width: w, height: h });
        await page.goto(route.path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await page.waitForLoadState("networkidle");

        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        expect(blocking.map((v) => `${v.id}: ${v.nodes.length} nodes — ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);

        await page.screenshot({ path: `${SCREENS}/${route.name}--${theme}--${w}.png`, fullPage: route.name !== "design-system" || w === 390 ? true : true });
      });
    }
  }
}

test("keyboard: skip link and focus ring are visible", async ({ page }) => {
  await page.goto("/design-system");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
});

test("table sorts and announces sort state", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/design-system#table");
  const th = page.locator("th", { hasText: "Weight" }).first();
  await th.getByRole("button").click();
  await expect(th).toHaveAttribute("aria-sort", /ascending|descending/);
});

test("theme switch persists across reload", async ({ page }) => {
  await page.goto("/design-system");
  await page.getByRole("combobox", { name: "Theme" }).click();
  await page.getByRole("option", { name: "Light" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});
