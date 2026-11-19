/**
 * Fails if a colour literal appears anywhere outside styles/tokens.css (brief 10).
 * Catches hex (#abc, #aabbcc, #aabbccdd) and rgb()/hsl()/oklch() functions.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCAN_DIRS = ["app", "components", "features", "lib", "stores", "types"];
const EXT = /\.(tsx?|css|mjs)$/;
const ALLOWED = new Set(["styles/tokens.css"]);

const HEX = /(?<![\w&/-])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![\w-])/g;
const FN = /\b(?:rgba?|hsla?|oklch|oklab)\(/g;

function walk(dir: string): string[] {
  let out: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out = out.concat(walk(p));
    else if (EXT.test(name)) out.push(p);
  }
  return out;
}

const violations: string[] = [];
for (const d of SCAN_DIRS) {
  for (const file of walk(join(root, d))) {
    const rel = relative(root, file);
    if (ALLOWED.has(rel)) continue;
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (HEX.test(line) || FN.test(line)) violations.push(`${rel}:${i + 1}: ${line.trim()}`);
        HEX.lastIndex = 0;
        FN.lastIndex = 0;
      });
  }
}

if (violations.length) {
  console.error("Colour literals found outside styles/tokens.css:");
  for (const v of violations) console.error("  " + v);
  process.exit(1);
}
console.log("No colour literals outside tokens.");
