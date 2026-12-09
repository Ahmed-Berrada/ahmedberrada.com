import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** WCAG 2 contrast between two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The tokens of one theme block of globals.css. */
function tokens(block: string): Record<string, string> {
  return Object.fromEntries([...block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})\b/g)].map((m) => [m[1], m[2]]));
}

const css = readFileSync("src/app/globals.css", "utf8");
const light = tokens(css.slice(css.indexOf(":root {"), css.indexOf("@media (prefers-color-scheme: dark)")));
const darkMedia = tokens(css.slice(css.indexOf("@media (prefers-color-scheme: dark)"), css.indexOf(':root[data-theme="dark"]')));
const darkChosen = tokens(css.slice(css.indexOf(':root[data-theme="dark"]'), css.indexOf("@theme inline")));

describe.each([
  ["light", light],
  ["dark", darkChosen],
])("%s theme", (_, t) => {
  it("keeps every text colour at 4.5:1 or more on the page and on instruments", () => {
    for (const fg of ["ink", "ink-2", "muted", "accent-ink", "bid", "ask"]) {
      for (const bg of ["ground", "sheet"]) expect(contrast(t[fg], t[bg]), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(t.muted, t.sunken), "muted on sunken").toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["on-accent"], t.accent), "text on yellow").toBeGreaterThanOrEqual(4.5);
  });

  it("keeps informative strokes at 3:1 or more", () => {
    for (const bg of ["ground", "sheet"]) expect(contrast(t.ui, t[bg]), `ui on ${bg}`).toBeGreaterThanOrEqual(3);
  });

  it("prints book prices and sizes in ink over the depth bars", () => {
    for (const bar of ["bid-soft", "ask-soft"]) expect(contrast(t.ink, t[bar]), `ink on ${bar}`).toBeGreaterThanOrEqual(7);
  });

  it("separates bid from ask by lightness, not only by hue", () => {
    expect(contrast(t.bid, t.ask)).toBeGreaterThanOrEqual(1.4);
  });
});

it("defines the same dark theme for the system setting and for the reader's choice", () => {
  expect(darkMedia).toEqual(darkChosen);
});
