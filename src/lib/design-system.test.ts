import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? sources(p) : p.endsWith(".tsx") ? [p] : [];
  });
}

const files = sources("components").map((p) => ({ p, text: readFileSync(p, "utf8") }));
const offenders = (re: RegExp) => files.flatMap(({ p, text }) => (text.match(re) ?? []).map((m) => `${p}: ${m}`));

it("sets text only from the type scale (globals.css @theme), never an ad hoc pixel size", () => {
  expect(offenders(/(?<![\w-])text-\[\d[^\]]*px\]/g)).toEqual([]);
  expect(offenders(/(?<![\w-])text-(xs|sm)(?![\w-])/g)).toEqual([]);
  // headings too: page titles use text-h1 / text-h2 / text-h3 / text-title, never Tailwind's own sizes or a clamp
  expect(offenders(/(?<![\w-])text-(lg|xl|[2-9]xl)(?![\w-])/g)).toEqual([]);
  expect(offenders(/(?<![\w-])text-\[clamp/g)).toEqual([]);
});

it("lays sections out on the 12-column grid, not on one-off column templates", () => {
  expect(offenders(/(lg|xl):grid-cols-\[[^\]]*\]/g)).toEqual([]);
});

it("uses no hard-coded colour: tokens only, so both themes hold", () => {
  expect(offenders(/#[0-9a-fA-F]{6}\b/g)).toEqual([]);
});
