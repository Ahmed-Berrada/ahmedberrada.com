import Rich from "./Rich";
import Figure from "./figures/Figure";
import type { Block, Lang } from "@/src/content/types";

/** Renders article blocks. Prose stays in a reading column; tables, code and figures may use the full width. */
/** `heading` is the level for "h" blocks: h3 under a case-study section, h2 directly under a note's title. */
export default function Blocks({ blocks, lang, heading = "h3" }: { blocks: Block[]; lang: Lang; heading?: "h2" | "h3" }) {
  const H = heading;
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.t) {
          case "p":
            return (
              <p key={i} className="mt-5 max-w-[44rem] text-prose leading-[1.7] text-ink-2 text-pretty">
                <Rich text={b.text} lang={lang} />
              </p>
            );
          case "h":
            return (
              <H key={i} className="mt-12 max-w-[44rem] font-display text-title leading-tight font-medium tracking-tight">
                {b.text}
              </H>
            );
          case "list":
            return (
              <ul key={i} className="mt-5 max-w-[44rem] space-y-3 text-prose leading-[1.65] text-ink-2">
                {b.items.map((it) => (
                  <li key={it} className="relative pl-6 before:absolute before:top-[0.85em] before:left-0 before:h-px before:w-3.5 before:bg-ink">
                    <Rich text={it} lang={lang} />
                  </li>
                ))}
              </ul>
            );
          case "code":
            return (
              <pre key={i} tabIndex={0} role="region" aria-label={`Code: ${b.text.split("\n")[0]}`} className="scroll-x [--scroll-bg:var(--sheet)] my-6 overflow-x-auto rounded-[6px] border border-line bg-sheet p-4 font-mono text-label leading-relaxed text-ink">
                <code>{b.text}</code>
              </pre>
            );
          case "table": {
            // A column whose every cell starts with a digit holds figures: right-aligned, tabular digits.
            const numeric = b.head.map((_, ci) => ci > 0 && b.rows.every((r) => /^\d/.test(r[ci])));
            return (
              <figure key={i} className="my-8">
                {/* Two-column tables wrap on phones; wider ones keep a minimum width and scroll, with a shadow cue. */}
                <div className="scroll-x overflow-x-auto" tabIndex={0} role="region" aria-label={b.note ?? b.head.join(", ")}>
                  <table className={`w-full border-collapse text-left text-small ${b.head.length > 3 ? "min-w-[520px]" : ""}`}>
                    <thead>
                      <tr className="border-b border-line-2">
                        {b.head.map((h, ci) => (
                          <th key={h} scope="col" className={`px-3 py-2.5 font-medium text-ink-2 ${numeric[ci] ? "text-right" : ""}`}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {b.rows.map((r, ri) => (
                        <tr key={ri} className="border-b border-line align-top">
                          {r.map((c, ci) => (
                            <td key={ci} className={`px-3 py-2.5 leading-snug ${ci === 0 ? "font-medium text-ink" : "text-ink-2"} ${numeric[ci] ? "text-right tabular" : ""}`}>
                              <Rich text={numeric[ci] ? c.replaceAll(" / ", "\u00a0/ ") : c} lang={lang} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {b.note && <figcaption className="mt-3 text-small text-muted">{b.note}</figcaption>}
              </figure>
            );
          }
          case "figure":
            return <Figure key={i} id={b.id} lang={lang} />;
        }
      })}
    </>
  );
}
