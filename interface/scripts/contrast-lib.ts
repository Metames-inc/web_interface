/**
 * Pure helpers for the contrast gate. Kept separate from the CLI so they are unit-tested.
 */

export type ThemeName = "dark" | "light";
export type TokenMap = Record<string, string>;

const HEX_RE = /^#([0-9a-f]{6})$/i;

export function relativeLuminance(hex: string): number {
  const m = HEX_RE.exec(hex);
  if (!m) throw new Error(`Not a 6-digit hex colour: ${hex}`);
  const channels = [0, 2, 4].map((i) => parseInt(m[1]!.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Extracts `--name: value;` declarations from the body of each matching selector block. */
function declarations(css: string, selectorTest: (selector: string) => boolean): TokenMap {
  const out: TokenMap = {};
  const blockRe = /([^{}]+)\{([^}]*)\}/g;
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const match of stripped.matchAll(blockRe)) {
    const selector = match[1]!.trim();
    if (!selectorTest(selector)) continue;
    for (const decl of match[2]!.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
      out[decl[1]!] = decl[2]!.trim();
    }
  }
  return out;
}

/** Resolves var() references and normalises to lowercase 6-digit hex. Non-hex values are dropped. */
function resolve(map: TokenMap): TokenMap {
  const resolved: TokenMap = {};
  const lookup = (name: string, depth = 0): string | undefined => {
    if (depth > 10) throw new Error(`var() cycle at --${name}`);
    const raw = map[name];
    if (raw === undefined) return undefined;
    const ref = /^var\(--([\w-]+)\)$/.exec(raw);
    if (ref) return lookup(ref[1]!, depth + 1);
    return raw;
  };
  for (const name of Object.keys(map)) {
    const v = lookup(name);
    if (v && /^#[0-9a-f]{6}$/i.test(v)) resolved[name] = v.toLowerCase();
  }
  return resolved;
}

export function parseThemes(css: string): Record<ThemeName, TokenMap> {
  const base = declarations(css, (s) => s.split(",").map((x) => x.trim()).includes(":root"));
  const dark = declarations(css, (s) => s.includes('[data-theme="dark"]'));
  const light = declarations(css, (s) => s.includes('[data-theme="light"]'));
  return {
    dark: resolve({ ...base, ...dark }),
    light: resolve({ ...base, ...light }),
  };
}

export type PairKind = "text" | "non-text";
export interface PairSpec {
  fg: string;
  bg: string;
  kind: PairKind;
  note?: string;
}
export interface PairResult extends PairSpec {
  theme: ThemeName;
  fgHex: string;
  bgHex: string;
  ratio: number;
  required: number;
  pass: boolean;
}

const SURFACES = ["bg", "surface", "surface-raised", "surface-hover"] as const;
const TEXT_TOKENS = [
  "text-primary",
  "text-secondary",
  "text-muted",
  "accent-text",
  "positive",
  "negative",
  "warning",
  "info",
  "simulation",
] as const;
const NON_TEXT_TOKENS = [
  "border-strong",
  "focus-ring",
  "accent",
  "chart-focus",
  "chart-context-1",
  "chart-context-2",
  "chart-context-3",
] as const;

/** The declared pair matrix. Every text token must be legible on every surface it can sit on. */
export const PAIRS: PairSpec[] = [
  ...TEXT_TOKENS.flatMap((fg) => SURFACES.map((bg) => ({ fg, bg, kind: "text" as const }))),
  { fg: "text-primary", bg: "accent-subtle", kind: "text", note: "active nav / selected row" },
  { fg: "accent-text", bg: "accent-subtle", kind: "text", note: "active nav label" },
  { fg: "text-secondary", bg: "accent-subtle", kind: "text", note: "selected row" },
  { fg: "accent-on", bg: "accent-fill", kind: "text", note: "primary button label" },
  ...NON_TEXT_TOKENS.flatMap((fg) =>
    (["bg", "surface", "surface-raised"] as const).map((bg) => ({ fg, bg, kind: "non-text" as const })),
  ),
  { fg: "border-strong", bg: "accent-subtle", kind: "non-text", note: "control on selected row" },
  { fg: "focus-ring", bg: "accent-subtle", kind: "non-text", note: "focus on selected row" },
];

export function evaluate(themes: Record<ThemeName, TokenMap>): PairResult[] {
  const results: PairResult[] = [];
  for (const theme of ["dark", "light"] as const) {
    const t = themes[theme];
    for (const pair of PAIRS) {
      const fgHex = t[pair.fg];
      const bgHex = t[pair.bg];
      if (!fgHex || !bgHex) throw new Error(`[${theme}] missing token: ${!fgHex ? pair.fg : pair.bg}`);
      const ratio = contrastRatio(fgHex, bgHex);
      const required = pair.kind === "text" ? 4.5 : 3;
      results.push({ ...pair, theme, fgHex, bgHex, ratio, required, pass: ratio >= required });
    }
  }
  return results;
}
