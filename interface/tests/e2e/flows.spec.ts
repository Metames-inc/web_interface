import { expect, test, type Page } from "@playwright/test";

async function ask(page: Page, text: string) {
  await page.goto("/");
  await page.getByLabel("Message", { exact: true }).fill(text);
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page).toHaveURL(/\/assistant\//);
  await expect(page.getByRole("button", { name: "Send message" })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('article[aria-busy="true"]')).toHaveCount(0, { timeout: 20_000 });
}

test("prompt 1: screen returns matching assets with sources", async ({ page }) => {
  await ask(page, "Find assets matching: dividend yield > 4%, low volatility, USD.");
  await expect(page.getByText(/assets in the sample universe match all three criteria/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Inference" }).or(page.getByLabel("Inference")).first()).toBeVisible();
  await expect(page.getByText("Context used", { exact: false }).first()).toBeVisible();
});

test("prompt 2: portfolio risks show exposure and memory in context", async ({ page }) => {
  await ask(page, "What are the biggest risks in my portfolio?");
  await expect(page.getByText(/Three risks stand out/)).toBeVisible();
  await page.getByText(/Context used/).first().click();
  await expect(page.getByText(/No single position above 10%/).first()).toBeVisible();
});

test("prompt 3: compare renders a comparison table", async ({ page }) => {
  await ask(page, "Compare these three companies.");
  await expect(page.getByRole("region", { name: "Comparison table" })).toBeVisible();
});

test("prompt 4: opportunities is framed as information", async ({ page }) => {
  await ask(page, "Find opportunities with $100,000 and moderate risk.");
  await expect(page.getByText(/This is information, not a recommendation/)).toBeVisible();
});

test("prompt 5: trade instruction routes to the Strategy builder and never executes", async ({ page }) => {
  await ask(page, "Buy 100 shares if price reaches $150 and sell at $200.");
  await expect(page.getByText(/Nothing has been executed/)).toBeVisible();
  await page.getByRole("button", { name: "Open in Strategy builder" }).click();
  await expect(page).toHaveURL(/\/strategies\/st_new_/);
  await expect(page.getByText("Draft").first()).toBeVisible();
  await expect(page.getByText(/which asset\?/i).first()).toBeVisible();
});

test("prompt 6: underperformance has attribution and chart", async ({ page }) => {
  await ask(page, "Explain why my portfolio underperformed last month.");
  await expect(page.getByText(/Three holdings explain most of the gap/)).toBeVisible();
  await expect(page.getByRole("figure").first()).toBeVisible();
});

test("other input returns Insufficient evidence", async ({ page }) => {
  await ask(page, "What will the weather be in Dubai?");
  await expect(page.getByText("Insufficient evidence", { exact: true })).toBeVisible();
});

test("full simulated strategy lifecycle with audit trail", async ({ page }) => {
  await page.goto("/strategies/new?asset=eq_nvli");
  await page.getByRole("button", { name: "Parse into spec" }).click();
  await page.getByRole("button", { name: "Save draft and edit" }).click();
  await expect(page).toHaveURL(/\/strategies\/st_new_/);
  await page.getByLabel("Max loss (%)").fill("8");
  await page.getByLabel("Expiry date (UTC)").fill("2027-03-31");
  await page.getByRole("button", { name: "Save spec" }).click();
  await page.getByRole("button", { name: "Run validation" }).click();
  await page.getByRole("button", { name: "Review and authorize" }).click();
  const label = await page.locator("label", { hasText: "Type the strategy name to confirm" }).innerText();
  const title = label.split(": ").slice(1).join(": ").trim();
  const authorize = page.getByRole("button", { name: "Authorize simulation" });
  await expect(authorize).toBeDisabled();
  await page.getByLabel(/Type the strategy name to confirm/).fill(title);
  await authorize.click();
  await expect(page.getByText("Active (simulated)").first()).toBeVisible();
  await page.getByRole("button", { name: "Run simulated price check" }).click();
  await expect(page.getByText(/Simulated buy of 100/).first()).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText(/paused/i).first()).toBeVisible();
  await page.getByRole("button", { name: "Cancel strategy" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel strategy" }).click();
  await expect(page.getByText("Cancelled").first()).toBeVisible();
  await page.getByRole("link", { name: "Activity" }).first().click();
  await expect(page.getByText(/active → paused/).first()).toBeVisible();
});

test("memory edit and delete work", async ({ page }) => {
  await page.goto("/memory");
  const first = page.getByRole("listitem").filter({ hasText: "Primary goal" });
  await first.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Edit memory item").fill("Primary goal: preserve capital.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Primary goal: preserve capital.")).toBeVisible();
  const row = page.getByRole("listitem").filter({ hasText: "Primary goal: preserve capital." });
  await row.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Primary goal: preserve capital.")).toHaveCount(0);
});

test("AskAboutThis attaches context and ⌘K sends it to the assistant", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/portfolio");
  await page.getByRole("button", { name: /Ask about this: Currency exposure/ }).click();
  await expect(page.getByLabel("Assistant context").getByText("Currency exposure")).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.getByPlaceholder("Ask about any asset, or jump to a page").fill("What are the biggest risks in my portfolio?");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/assistant\//);
  await expect(page.getByText(/Three risks stand out/)).toBeVisible({ timeout: 20_000 });
});

test("keyboard: skip link and sidebar navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/portfolio");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Portfolio" })).toHaveAttribute("aria-current", "page");
});
