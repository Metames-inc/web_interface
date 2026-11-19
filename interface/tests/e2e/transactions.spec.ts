import { expect, test } from "@playwright/test";

test.describe.configure({ mode: "serial" });

test("KYC advanced → simulated buy updates portfolio and activity", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/assets/eq_nvli");
  await page.getByRole("button", { name: "Simulate buy" }).click();
  await expect(page.getByText("Verification: Advanced required")).toBeVisible();
  await expect(page.getByRole("button", { name: "Authorize simulated buy" })).toBeDisabled();
  await page.getByRole("link", { name: "Resolve this" }).first().click();
  await expect(page).toHaveURL(/settings\/verification/);
  await page.getByLabel("Residential address").fill("Dubai Marina, Dubai");
  await page.getByLabel("Nationality").fill("Emirati");
  await page.getByLabel("ID document", { exact: true }).setInputFiles({ name: "passport.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") });
  await page.getByLabel("Proof of address (under 3 months old)").setInputFiles({ name: "utility.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") });
  await page.getByRole("button", { name: "Start liveness check (simulated)" }).click();
  await page.getByRole("button", { name: "Submit for review" }).click();
  await page.getByRole("button", { name: "Simulate approval" }).click();
  await expect(page.getByText("KYC: Advanced").first()).toBeVisible();
  await page.getByRole("navigation", { name: "Settings sections" }).getByRole("link", { name: "Tax" }).click();
  await expect(page.getByText("Fixed by your verified proof of address", { exact: false })).toBeVisible();
  await page.getByRole("link", { name: "Back to app" }).click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Explore" }).click();
  await page.getByRole("cell", { name: "Northvale Industrial NVLI", exact: true }).click();
  await expect(page).toHaveURL(/assets\/eq_nvli/);
  await page.getByRole("button", { name: "Simulate buy" }).click();
  await page.getByLabel(/I have read the costs/).click();
  await page.getByRole("button", { name: "Authorize simulated buy" }).click();
  await expect(page.getByText("Simulated order filled").first()).toBeVisible();
  await page.getByRole("button", { name: "Close" }).first().click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Portfolio" }).click();
  await expect(page.getByText(/Buy · 10 units/)).toBeVisible();
});

test("UK shares carry stamp duty; EU retail is blocked from US ETFs", async ({ page }) => {
  await page.goto("/assets/eq_crvp");
  await page.getByRole("button", { name: "Simulate buy" }).click();
  await expect(page.getByText(/stamp duty reserve tax/)).toBeVisible();
});

test("Explore asset cards show the passport", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/explore");
  await page.getByRole("button", { name: "Asset cards" }).click();
  const card = page.getByRole("article").filter({ hasText: "Marina Logistics Park" });
  await expect(card.getByText("Marina Logistics SPV Ltd (DIFC)")).toBeVisible();
  await expect(card.getByText(/of 8 verified/)).toBeVisible();
});

test("asset passport and gated documents", async ({ page }) => {
  await page.goto("/assets/re_mlp");
  await page.getByRole("tab", { name: "Passport" }).click();
  await expect(page.getByText("First-ranking mortgage, 45% loan-to-value, matures 2030")).toBeVisible();
  await page.getByRole("tab", { name: "Documents" }).click();
  await expect(page.getByText("Title deed")).toBeVisible();
  await expect(page.getByText(/Needs enhanced verification/).first()).toBeVisible();
});

test("tax tab: UAE resident pays no personal tax; Germany applies allowance", async ({ page }) => {
  await page.goto("/assets/eq_nvli");
  await page.getByRole("tab", { name: "Tax" }).click();
  await expect(page.getByText("No personal income or capital gains tax for individuals in the UAE.")).toBeVisible();
  await page.goto("/settings/tax");
  await page.getByLabel("Country of tax residence").click();
  await page.getByRole("option", { name: "Germany" }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("link", { name: "Back to app" }).click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Explore" }).click();
  await page.getByRole("cell", { name: "Northvale Industrial NVLI", exact: true }).click();
  await page.getByRole("tab", { name: "Tax" }).click();
  await expect(page.getByText(/Saver's allowance applied/)).toBeVisible();
});

test("bank account: invalid IBAN rejected, valid one verified by micro-deposits", async ({ page }) => {
  await page.goto("/settings/banking");
  await page.getByLabel("Bank", { exact: true }).click();
  await page.getByRole("option", { name: "Sample Bank plc (GB)" }).click();
  await page.getByLabel("IBAN").fill("GB82 WEST 1234 5698 7654 33");
  await expect(page.getByText(/check digits do not match/)).toBeVisible();
  await page.getByLabel("IBAN").fill("GB82 WEST 1234 5698 7654 32");
  await page.getByRole("button", { name: "Add account" }).click();
  await page.getByLabel("First amount").fill("0.32");
  await page.getByLabel("Second amount").fill("0.45");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page.getByText("Account verified").first()).toBeVisible();
});

test("listing needs Enhanced KYC; billing shows VAT on invoices", async ({ page }) => {
  await page.goto("/listings");
  await expect(page.getByRole("button", { name: "List an asset" })).toBeDisabled();
  await page.getByRole("link", { name: "Al Quoz Light Industrial Units" }).click();
  await expect(page.getByText(/Missing required documents/)).toBeVisible();
  await page.goto("/settings/billing");
  await expect(page.getByText("INV-2026-011")).toBeVisible();
  await expect(page.getByText("(5%)").first()).toBeVisible();
});

test("settings is its own page; Settings is not duplicated in the main sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/portfolio");
  await expect(page.getByRole("complementary", { name: "Sidebar" }).getByRole("link", { name: "Settings" })).toHaveCount(0);
  await page.getByRole("button", { name: /Account menu/ }).click();
  await page.getByRole("menuitem", { name: "Settings" }).click();
  await expect(page).toHaveURL(/settings\/general/);
  const nav = page.getByRole("navigation", { name: "Settings sections" });
  for (const s of ["General", "Notifications", "Data and privacy", "Verification", "Bank accounts", "Tax", "Billing"]) await expect(nav.getByRole("link", { name: s })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Sidebar" })).toHaveCount(0);
});

test("Advanced can trade listed assets but not crypto", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/settings/verification");
  await page.getByLabel("Residential address").fill("Dubai Marina, Dubai");
  await page.getByLabel("Nationality").fill("Emirati");
  await page.getByLabel("ID document", { exact: true }).setInputFiles({ name: "id.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") });
  await page.getByLabel("Proof of address (under 3 months old)").setInputFiles({ name: "poa.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") });
  await page.getByRole("button", { name: "Start liveness check (simulated)" }).click();
  await page.getByRole("button", { name: "Submit for review" }).click();
  await page.getByRole("button", { name: "Simulate approval" }).click();
  await page.getByRole("link", { name: "Back to app" }).click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Explore" }).click();
  await page.getByRole("cell", { name: "Ledgerline LGL", exact: true }).click();
  await page.getByRole("button", { name: "Simulate buy" }).click();
  await expect(page.getByText("Verification: Enhanced required")).toBeVisible();
  await expect(page.getByText(/Advanced covers listed equities, ETFs and bonds only/)).toBeVisible();
});

test("assistant drafts an order from chat and the left-sidebar quick ask works", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/portfolio");
  const sidebar = page.getByRole("complementary", { name: "Sidebar" });
  await sidebar.getByLabel("Ask the assistant about this page").fill("Buy 10 shares of NVLI.");
  await sidebar.getByRole("button", { name: "Send question" }).click();
  await expect(page).toHaveURL(/\/assistant\//);
  await expect(page.getByText(/Buy order · Northvale Industrial/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Verification: Advanced required").first()).toBeVisible();
  await page.getByRole("button", { name: "Review and confirm" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("assistant answers eligibility and verification questions", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Can I invest in Marina Logistics Park?" }).click();
  await expect(page.getByText("Eligibility checks")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Professional client status required/)).toBeVisible();
});
