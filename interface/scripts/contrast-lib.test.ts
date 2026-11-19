import { describe, expect, it } from "vitest";
import { contrastRatio, parseThemes } from "./contrast-lib";

describe("contrastRatio", () => {
  it("matches WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrastRatio("#00bfff", "#ffffff")).toBeCloseTo(2.12, 2);
    expect(contrastRatio("#6b7280", "#0a0a0a")).toBeCloseTo(4.1, 1);
  });
});

describe("parseThemes", () => {
  it("resolves var() chains and theme overrides", () => {
    const css = `
      :root { --a: #ffffff; --x: var(--a); }
      :root, :root[data-theme="dark"] { --fg: var(--x); }
      :root[data-theme="light"] { --fg: #000000; }
    `;
    const t = parseThemes(css);
    expect(t.dark.fg).toBe("#ffffff");
    expect(t.light.fg).toBe("#000000");
  });
});
