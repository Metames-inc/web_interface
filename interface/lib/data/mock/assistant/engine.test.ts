import { describe, expect, it } from "vitest";
import { matchIntent, resolveAsset, runScript } from "./engine";

describe("assistant as action engine (D36)", () => {
  it("routes action prompts to the right intent", () => {
    expect(matchIntent("Buy 10 shares of NVLI.")).toBe("order");
    expect(matchIntent("Buy 100 shares if price reaches $150 and sell at $200.")).toBe("strategy");
    expect(matchIntent("Withdraw $1,000 to my bank account.")).toBe("withdraw");
    expect(matchIntent("What tax would I pay if I sell NVLI?")).toBe("tax");
    expect(matchIntent("Can I invest in Marina Logistics Park?")).toBe("eligibility");
    expect(matchIntent("What does my verification level unlock?")).toBe("kyc");
    expect(matchIntent("I want to list my property")).toBe("list_asset");
  });
  it("resolves assets by ticker and by name", () => {
    expect(resolveAsset("Buy 10 shares of NVLI", [])?.id).toBe("eq_nvli");
    expect(resolveAsset("Can I invest in Marina Logistics Park?", [])?.id).toBe("re_mlp");
  });
  it("an order prompt drafts an order and never executes it", () => {
    const r = runScript("Buy 10 shares of NVLI.", []);
    const draft = r.blocks.find((b) => b.type === "order_draft");
    expect(draft).toBeDefined();
    const first = r.blocks[0]!;
    expect(first.type === "summary" && first.text).toMatch(/Nothing has been executed|Nothing executes/);
  });
  it("eligibility for a private placement explains the blocks", () => {
    const r = runScript("Can I invest in Marina Logistics Park?", []);
    const e = r.blocks.find((b) => b.type === "eligibility");
    expect(e && e.type === "eligibility" && e.result.allowed).toBe(false);
  });
});
