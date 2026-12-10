"use client";
import { useInView } from "@/src/lib/useInView";
import { fill, fmtDate, fmtDec } from "@/src/lib/format";
import type { Dict } from "@/src/content";
import { nsPerPath, pricerRun, vsNumpy, type PricerBackend } from "@/src/content/bench/pricer";
import type { Lang } from "@/src/content/types";

/**
 * Time per simulated path of the same 100 million-path pricing on one named machine, drawn to scale against
 * single-threaded NumPy. Source: `src/content/bench/pricer.ts`.
 */
export default function SpeedupChart({ t, lang }: { t: Dict["work"]["pricerChart"]; lang: Lang }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.4);
  const runs: { id: PricerBackend; label: string; stack: string }[] = [
    { id: "numpy", label: t.numpy, stack: t.numpyStack },
    { id: "cupy", label: t.cupy, stack: t.cupyStack },
    { id: "numbaCuda", label: t.numba, stack: t.numbaStack },
  ];
  const base = nsPerPath("numpy");

  return (
    <figure ref={ref}>
      <ul className="space-y-4">
        {runs.map((r, i) => {
          const ns = nsPerPath(r.id);
          const gpu = r.id !== "numpy";
          return (
            <li key={r.id}>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-small">
                  <span className={gpu ? "font-medium" : ""}>{r.label}</span> <span className="text-muted">{r.stack}</span>
                </span>
                <span className={`text-right font-mono text-small tabular ${gpu ? "text-ink" : "text-ink-2"}`}>
                  {fmtDec(ns, lang, ns < 10 ? 2 : 1)} ns{gpu ? `, ${fill(t.faster, { n: Math.round(vsNumpy(r.id)) })}` : ""}
                </span>
              </div>
              <div className="h-2.5 rounded-sm bg-sunken">
                <div
                  className={`h-full rounded-sm transition-[width] duration-1000 ease-out ${gpu ? "bg-ink" : "bg-ui"}`}
                  style={{ width: seen ? `${Math.max(0.6, (ns / base) * 100)}%` : "0%", transitionDelay: `${i * 150}ms` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <figcaption className="mt-4 text-small text-muted">
        {fill(t.caption, { gpu: pricerRun.machine.gpu, cpu: pricerRun.machine.cpu, date: fmtDate(pricerRun.date, lang) })}
      </figcaption>
    </figure>
  );
}
