"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useInView, usePrefersReducedMotion } from "@/src/lib/useInView";
import { fill, fmtDec, fmtInt } from "@/src/lib/format";
import { BINS, BS, P, STEPS, TARGET_PATHS, Y_MAX, Y_MIN } from "@/src/lib/mcsim";
import type { WorkerIn, WorkerOut } from "@/src/lib/montecarlo.worker";
import type { Dict } from "@/src/content";
import type { Lang } from "@/src/content/types";

const FAN_H = 260;
const CONV_H = 150;
const SEED = 17;
/** The convergence panel's x axis: from a thousand paths to the target, on a log scale. */
const X_MIN = 1_000;
/** Its y axis: the exact price plus or minus this much. */
const Y_SPAN = 0.9;

interface Point {
  paths: number;
  price: number;
  ci: number;
}

interface View {
  paths: Float64Array[];
  hist: Uint32Array;
  /** Every estimate the worker reported in this run, in order: the convergence curve. */
  history: Point[];
}

interface Palette {
  ink: string;
  ink2: string;
  muted: string;
  ui: string;
  line: string;
  accent: string;
  sheet: string;
  mono: string;
}

function readPalette(el: HTMLElement): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (n: string) => css.getPropertyValue(n).trim();
  return {
    ink: v("--ink"),
    ink2: v("--ink-2"),
    muted: v("--muted"),
    ui: v("--ui"),
    line: v("--line"),
    accent: v("--accent"),
    sheet: v("--sheet"),
    mono: getComputedStyle(el).getPropertyValue("--font-martian").trim() || "monospace",
  };
}

/** Sizes a canvas to its CSS box at the device's pixel ratio and returns a context in CSS pixels. */
function prepare(canvas: HTMLCanvasElement, height: number): { ctx: CanvasRenderingContext2D; w: number } {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(height * dpr);
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, height);
  return { ctx, w };
}

/** Value at quantile q of a sorted array. */
const quantile = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))];

/**
 * Two drawings of one simulation. Above: the price paths as a fan, with the bands that hold 50% and 90% of them, the
 * median, the strike and the distribution of prices at maturity. Below: the estimate as paths accumulate, on a log
 * scale, with its 95% interval narrowing onto the exact Black-Scholes price. Yellow marks only the latest estimate.
 * The simulation runs in a Web Worker; this component only draws what the worker sends.
 */
export default function MonteCarloLab({ t, lang }: { t: Dict["work"]["mcUi"]; lang: Lang }) {
  const reduced = usePrefersReducedMotion();
  const [wrapRef, seen] = useInView<HTMLDivElement>(0.25);
  const fanRef = useRef<HTMLCanvasElement>(null);
  const convRef = useRef<HTMLCanvasElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const view = useRef<View>({ paths: [], hist: new Uint32Array(BINS), history: [] });
  const frame = useRef(0);
  const palette = useRef<Palette | null>(null);
  const runs = useRef(0);
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [stats, setStats] = useState<Point>({ paths: 0, price: 0, ci: Infinity });

  const drawFan = useCallback((c: Palette) => {
    const canvas = fanRef.current;
    if (!canvas) return;
    const { ctx, w } = prepare(canvas, FAN_H);
    const s = view.current;
    const histW = Math.min(96, w * 0.2);
    const gap = 10;
    const plotW = w - histW - gap;
    const y = (v: number) => FAN_H - 14 - ((v - Y_MIN) / (Y_MAX - Y_MIN)) * (FAN_H - 22);
    const x = (i: number) => (i / STEPS) * plotW;

    // Price grid: a few quiet rules, labelled at the left edge.
    ctx.font = `11px ${c.mono}`;
    ctx.lineWidth = 1;
    for (let v = 60; v <= 160; v += 20) {
      const py = Math.round(y(v)) + 0.5;
      ctx.strokeStyle = c.line;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(plotW, py);
      ctx.stroke();
    }

    // Every drawn path, thin and faint: together they read as a density.
    ctx.strokeStyle = c.ui;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 0.75;
    for (const path of s.paths) {
      ctx.beginPath();
      for (let i = 0; i <= STEPS; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, x(i), y(path[i]));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // The bands that hold 90% and 50% of the paths at each date, and the median.
    if (s.paths.length >= 20) {
      const q: number[][] = [];
      for (let i = 0; i <= STEPS; i++) {
        const col = s.paths.map((p) => p[i]).sort((a, b) => a - b);
        q.push([0.05, 0.25, 0.5, 0.75, 0.95].map((k) => quantile(col, k)));
      }
      const band = (lo: number, hi: number, alpha: number) => {
        ctx.fillStyle = c.ink;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        for (let i = 0; i <= STEPS; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, x(i), y(q[i][hi]));
        for (let i = STEPS; i >= 0; i--) ctx.lineTo(x(i), y(q[i][lo]));
        ctx.closePath();
        ctx.fill();
      };
      band(0, 4, 0.07);
      band(1, 3, 0.1);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= STEPS; i++) (i ? ctx.lineTo : ctx.moveTo).call(ctx, x(i), y(q[i][2]));
      ctx.stroke();
    }

    // Prices at maturity: above the strike the call pays, so those bars are in ink.
    const max = Math.max(1, ...s.hist);
    const top = y(Y_MAX);
    const binH = (y(Y_MIN) - top) / BINS;
    for (let b = 0; b < BINS; b++) {
      const v = Y_MIN + ((b + 0.5) / BINS) * (Y_MAX - Y_MIN);
      const pays = v > P.k;
      ctx.fillStyle = pays ? c.ink : c.ui;
      ctx.globalAlpha = pays ? 0.75 : 0.55;
      const len = (s.hist[b] / max) * histW;
      ctx.fillRect(w - histW, y(Y_MIN) - (b + 1) * binH + 0.5, len, Math.max(1, binH - 1));
    }
    ctx.globalAlpha = 1;

    // The strike, across both.
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = c.ink2;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, Math.round(y(P.k)) + 0.5);
    ctx.lineTo(w, Math.round(y(P.k)) + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // Labels on a sheet-coloured backing so the paths do not run through them.
    const tag = (text: string, tx: number, ty: number, align: CanvasTextAlign = "left") => {
      ctx.textAlign = align;
      const tw = ctx.measureText(text).width;
      const bx = align === "right" ? tx - tw - 4 : tx - 4;
      ctx.fillStyle = c.sheet;
      ctx.fillRect(bx, ty - 11, tw + 8, 15);
      ctx.fillStyle = c.ink2;
      ctx.fillText(text, tx, ty);
    };
    tag(`K = ${P.k}`, 6, y(P.k) - 6);
    for (let v = 60; v <= 160; v += 40) if (v !== P.k) tag(String(v), 6, y(v) + 4);
    tag(t.maturity, w - 4, FAN_H - 2, "right");
    tag(t.today, 4, FAN_H - 2);
    ctx.textAlign = "left";
  }, [t.maturity, t.today]);

  const drawConv = useCallback(
    (c: Palette) => {
      const canvas = convRef.current;
      if (!canvas) return;
      const { ctx, w } = prepare(canvas, CONV_H);
      const pts = view.current.history.filter((p) => p.paths >= X_MIN && Number.isFinite(p.ci));
      const left = 8;
      const right = w - 8;
      const top = 14;
      const bottom = CONV_H - 22;
      const lx = (n: number) => left + ((Math.log10(n) - Math.log10(X_MIN)) / (Math.log10(TARGET_PATHS) - Math.log10(X_MIN))) * (right - left);
      const py = (v: number) => {
        const k = (v - (BS - Y_SPAN)) / (2 * Y_SPAN);
        return bottom - Math.min(1, Math.max(0, k)) * (bottom - top);
      };

      // Axis: thousands of paths, on a log scale.
      ctx.font = `11px ${c.mono}`;
      ctx.lineWidth = 1;
      ctx.fillStyle = c.muted;
      for (const [n, label] of [
        [1e3, "1k"],
        [1e4, "10k"],
        [1e5, "100k"],
        [1e6, "1M"],
      ] as const) {
        const px = Math.round(lx(n)) + 0.5;
        ctx.strokeStyle = c.line;
        ctx.beginPath();
        ctx.moveTo(px, top);
        ctx.lineTo(px, bottom);
        ctx.stroke();
        ctx.textAlign = n === 1e3 ? "left" : n === 1e6 ? "right" : "center";
        ctx.fillText(label, px, CONV_H - 6);
      }
      ctx.textAlign = "left";

      // The 95% interval around the estimate, then the estimate itself.
      if (pts.length > 1) {
        ctx.fillStyle = c.ink;
        ctx.globalAlpha = 0.1;
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, lx(p.paths), py(p.price + p.ci)));
        for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(lx(pts[i].paths), py(pts[i].price - pts[i].ci));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, lx(p.paths), py(p.price)));
        ctx.stroke();
      } else if (pts.length === 1) {
        // a single estimate (the first picture): its interval as an error bar
        const p = pts[0];
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lx(p.paths), py(p.price - p.ci));
        ctx.lineTo(lx(p.paths), py(p.price + p.ci));
        ctx.stroke();
      }

      // The exact price.
      const bsY = Math.round(py(BS)) + 0.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = c.ink2;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, bsY);
      ctx.lineTo(right, bsY);
      ctx.stroke();
      ctx.setLineDash([]);
      const label = fill(t.exact, { bs: fmtDec(BS, lang, 3) });
      const lw = ctx.measureText(label).width;
      ctx.fillStyle = c.sheet;
      ctx.fillRect(right - lw - 8, bsY - 17, lw + 8, 15);
      ctx.fillStyle = c.ink2;
      ctx.textAlign = "right";
      ctx.fillText(label, right - 4, bsY - 6);
      ctx.textAlign = "left";

      // Here and now: the latest estimate.
      const last = pts.at(-1);
      if (last) {
        ctx.fillStyle = c.accent;
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(lx(last.paths), py(last.price), 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    },
    [t.exact, lang],
  );

  const draw = useCallback(() => {
    const el = fanRef.current;
    if (!el) return;
    if (!palette.current) palette.current = readPalette(el);
    drawFan(palette.current);
    drawConv(palette.current);
  }, [drawFan, drawConv]);

  /** Coalesce bursts of worker messages into one repaint per animation frame. */
  const scheduleDraw = useCallback(() => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      draw();
    });
  }, [draw]);

  // Start the worker when the lab first scrolls into view; it answers with a first snapshot.
  useEffect(() => {
    if (!seen || workerRef.current) return;
    let worker: Worker;
    try {
      worker = new Worker(new URL("../src/lib/montecarlo.worker.ts", import.meta.url), { type: "module" });
    } catch {
      return; // no worker support: the panel stays empty rather than freezing the page
    }
    worker.onmessage = (e: MessageEvent<WorkerOut>) => {
      const m = e.data;
      if (m.reset) view.current = { paths: [], hist: new Uint32Array(BINS), history: [] };
      view.current.paths.push(...m.newPaths);
      view.current.hist = m.hist;
      if (m.paths > 0) view.current.history.push({ paths: m.paths, price: m.price, ci: m.ci });
      setStats({ paths: m.paths, price: m.price, ci: m.ci });
      if (m.done) setPhase("done");
      scheduleDraw();
    };
    workerRef.current = worker;
    worker.postMessage({ type: "snapshot", seed: SEED } satisfies WorkerIn);
  }, [seen, scheduleDraw]);

  useEffect(
    () => () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  // Redraw on resize, and read the colours again when the theme changes.
  useEffect(() => {
    const ro = new ResizeObserver(() => draw());
    if (fanRef.current) ro.observe(fanRef.current);
    const repaint = () => {
      palette.current = null;
      draw();
    };
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", repaint);
    window.addEventListener("themechange", repaint);
    return () => {
      ro.disconnect();
      scheme.removeEventListener("change", repaint);
      window.removeEventListener("themechange", repaint);
    };
  }, [draw]);

  // Only on request. With reduced motion the worker answers once, with the finished result.
  const start = () => {
    if (!workerRef.current || phase === "running") return;
    runs.current += 1;
    setPhase("running");
    workerRef.current.postMessage({ type: "run", seed: SEED + runs.current, instant: reduced } satisfies WorkerIn);
  };

  const err = stats.paths ? Math.abs(stats.price - BS) : null;

  return (
    <div ref={wrapRef} className="overflow-hidden rounded-[6px] border border-line-2 bg-sheet">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <p className="font-mono text-micro text-ink-2">{t.header}</p>
        {/* aria-disabled rather than disabled, so a keyboard user's focus stays on the button during the run. */}
        <button
          type="button"
          onClick={start}
          aria-disabled={phase === "running"}
          className="demo-button shrink-0 aria-disabled:cursor-progress aria-disabled:opacity-60"
        >
          {phase === "running" ? t.running : phase === "done" ? t.runAgain : t.run}
        </button>
      </div>
      <div className="px-3 pt-3">
        <canvas ref={fanRef} className="block w-full" style={{ height: FAN_H }} role="img" aria-label={t.aria} />
      </div>
      <div className="border-t border-line px-3 pt-2.5 pb-1">
        <p className="px-1 text-label text-ink-2">{t.convTitle}</p>
        <canvas ref={convRef} className="block w-full" style={{ height: CONV_H }} role="img" aria-label={t.convAria} />
      </div>
      <p role="status" className="sr-only">
        {phase === "done"
          ? fill(t.done, { price: fmtDec(stats.price, lang, 3), ci: fmtDec(stats.ci, lang, 3), paths: fmtInt(stats.paths, lang), bs: fmtDec(BS, lang, 3) })
          : ""}
      </p>
      {/* Four columns only when the panel itself is wide: in a half-width column they would collide. */}
      <div className="@container border-t border-line">
        <div className="grid grid-cols-2 @lg:grid-cols-4">
          <Cell label={t.paths} value={fmtInt(stats.paths, lang)} />
          <Cell label={t.monteCarlo} value={stats.paths ? `${fmtDec(stats.price, lang, 3)} ± ${fmtDec(stats.ci, lang, 3)}` : "–"} strong />
          <Cell label={t.blackScholes} value={fmtDec(BS, lang, 3)} />
          <Cell label={t.absError} value={err == null ? "–" : fmtDec(err, lang, 4)} />
        </div>
      </div>
    </div>
  );
}

function Cell({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="border-line px-4 py-2.5 odd:border-r @lg:not-last:border-r">
      <p className="font-mono text-micro text-muted">{label}</p>
      <p className={`font-mono text-label whitespace-nowrap tabular ${strong ? "font-medium text-ink" : "text-ink-2"}`}>{value}</p>
    </div>
  );
}
