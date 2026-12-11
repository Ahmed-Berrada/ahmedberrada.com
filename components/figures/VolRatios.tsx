import { SCALE, belowOne, ratioGrid, ratioText, volarena, type Horizon } from "@/src/content/bench/volarena";
import type { Dict } from "@/src/content";
import type { Lang } from "@/src/content/types";
import { fill, fmtDate, fmtDec, fmtInt } from "@/src/lib/format";

type T = Dict["figures"]["vol"];

/** Model names as their authors write them, the same in every language. */
const NAMES: Record<string, string> = {
  "chronos-2": "Chronos-2",
  "moirai-2": "Moirai 2",
  "timesfm-2.5": "TimesFM 2.5",
  tirex: "TiRex",
  ttm: "TTM",
};

const pos = (v: number) => `${((Math.min(SCALE.hi, Math.max(SCALE.lo, v)) - SCALE.lo) / (SCALE.hi - SCALE.lo)) * 100}%`;

function Legend({ t }: { t: T }) {
  return (
    <p className="mt-2 mb-4 flex flex-wrap gap-x-6 gap-y-1.5 text-small text-ink-2">
      <span className="flex items-center gap-2">
        <span aria-hidden className="size-3 rounded-full border-2 border-ink bg-ink" />
        {t.lower}
      </span>
      <span className="flex items-center gap-2">
        <span aria-hidden className="size-3 rounded-full border-2 border-ink bg-ground" />
        {t.higher}
      </span>
    </p>
  );
}

/**
 * VolArena's backtest as a table of dot plots: per model and asset, the ratio of its QLIKE loss to the benchmark's
 * (seasonal log-HAR at 1h, log-HAR at 1d and 1w), on one shared scale with the benchmark as a bar at 1. Yellow only
 * below 1. Every value is printed, so colour is never the only cue. Static: no script.
 */
export default function VolRatios({ t, lang, horizons, id }: { t: T; lang: Lang; horizons: Horizon[]; id: string }) {
  const one = pos(1);
  return (
    <figure className="my-10" aria-labelledby={`${id}-caption`}>
      {horizons.map((h, hi) => {
        const g = ratioGrid(h);
        const n = g.at(g.models[0], g.assets[0]).n;
        const titleId = `${id}-${h}`;
        return (
          <div key={h} className={hi > 0 ? "mt-10" : ""}>
            <p id={titleId} className="font-medium">
              {fill(t.table, { horizon: t.horizons[h], n: fmtInt(n, lang) })}
              <span className="block text-small font-normal text-ink-2">{t.tableSub}</span>
            </p>
            {hi === 0 && <Legend t={t} />}
            <div className={`scroll-x overflow-x-auto ${hi > 0 ? "mt-3" : ""}`} tabIndex={0} role="region" aria-labelledby={titleId}>
              <table className="w-full min-w-[320px] table-fixed border-collapse text-left text-small">
                <thead>
                  <tr className="border-b border-line-2">
                    <th scope="col" className="w-[28%] py-2 pr-2 font-medium text-ink-2">
                      {t.model}
                    </th>
                    {g.assets.map((a) => (
                      <th key={a} scope="col" className="px-2 pt-2 pb-1 font-medium text-ink-2">
                        {a}
                        {/* the scale every dot below is drawn on */}
                        <span aria-hidden className="relative mt-1 block h-4 font-mono text-micro font-normal text-muted">
                          {[0.8, 1, 1.2].map((v) => (
                            <span key={v} className="absolute top-0 -translate-x-1/2" style={{ left: pos(v) }}>
                              {fmtDec(v, lang, 1)}
                            </span>
                          ))}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {g.models.map((m) => (
                    <tr key={m} className="border-b border-line">
                      <th scope="row" className="py-2.5 pr-2 font-medium whitespace-nowrap">
                        {NAMES[m] ?? m}
                      </th>
                      {g.assets.map((a) => {
                        const r = g.at(m, a).ratio;
                        const below = r < 1;
                        return (
                          <td key={a} className="px-2 py-2.5 align-top">
                            <span className={`block font-mono text-small tabular ${below ? "font-semibold text-ink" : "text-ink-2"}`}>{ratioText(r, lang)}</span>
                            <span aria-hidden className="relative mt-1.5 block h-3">
                              <span className="absolute inset-x-0 top-1/2 h-px bg-line-2" />
                              <span
                                className={`absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink sm:size-3 ${below ? "bg-ink" : "bg-ground"}`}
                                style={{ left: pos(r) }}
                              />
                              {/* the benchmark, drawn over the dots so a ratio near 1 never hides it */}
                              <span className="absolute -top-0.5 z-10 h-4 w-px -translate-x-1/2 bg-ink" style={{ left: one }} />
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
      <figcaption id={`${id}-caption`} className="mt-4 max-w-[46rem] text-small text-muted">
        {fill(t.note, { from: fmtDate(volarena.window.from, lang), to: fmtDate(volarena.window.to, lang) })}
      </figcaption>
    </figure>
  );
}

/** On a phone, the home card's proof in three lines, from the same data; the full table is in the case study. */
export function VolSummary({ title, item, week, lang }: { title: string; item: string; week: string; lang: Lang }) {
  const w = belowOne("1w");
  return (
    <div className="border-t border-line pt-5">
      <p className="text-small text-ink-2">{title}</p>
      <ul className="mt-3 space-y-1.5 font-mono text-small tabular">
        {belowOne("1h").map((r) => (
          <li key={r.asset} className="flex items-center gap-3">
            <span aria-hidden className={`size-3 rounded-full border-2 border-ink ${r.k > 0 ? "bg-ink" : "bg-ground"}`} />
            {fill(item, { asset: r.asset, k: fmtInt(r.k, lang), n: fmtInt(r.n, lang) })}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-small text-ink-2">{fill(week, { k: fmtInt(Math.max(...w.map((r) => r.k)), lang), n: fmtInt(w[0].n, lang) })}</p>
    </div>
  );
}
