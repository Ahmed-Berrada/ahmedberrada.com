/**
 * The European-option backends of the Monte Carlo pricer, as recorded by `python -m mcpricer.bench` in
 * https://github.com/Ahmed-Berrada/Monte-Carlo-Option-Pricing (`results/gpu-rtx4050-laptop.json`, 2026-12-09).
 * European call, S0 = 100, K = 105, r = 5 %, sigma = 20 %, T = 1 year, float64, seed 42, best of 3 after a warm-up.
 * Every figure names its machine. The repository holds no other GPU run (no Tesla T4 run is published there):
 * add one here only from a result file.
 */
export const pricerRun = {
  date: "2026-12-09",
  source: "https://github.com/Ahmed-Berrada/Monte-Carlo-Option-Pricing/blob/main/results/gpu-rtx4050-laptop.json",
  machine: {
    gpu: "NVIDIA GeForce RTX 4050 Laptop GPU",
    cpu: "AMD Ryzen 7 7735HS",
  },
  blackScholes: 8.021352235143176,
  backends: {
    /** A plain Python loop, timed on 1 million paths only: it is not run at 100 million. */
    pythonLoop: { paths: 1_000_000, seconds: 0.7178401, insideCi95: true },
    numpy: { paths: 100_000_000, seconds: 2.955045, insideCi95: true },
    cupy: { paths: 100_000_000, seconds: 0.134903, insideCi95: true },
    /** This run's estimate fell just outside its own 95 % interval (error 0.0029, half-width 0.0026). */
    numbaCuda: { paths: 100_000_000, seconds: 0.0836245, insideCi95: false },
  },
} as const;

export type PricerBackend = keyof typeof pricerRun.backends;

/** Nanoseconds per simulated path. */
export function nsPerPath(b: PricerBackend): number {
  const r = pricerRun.backends[b];
  return (r.seconds / r.paths) * 1e9;
}

/** How many times faster than single-threaded NumPy, per path. */
export function vsNumpy(b: PricerBackend): number {
  return nsPerPath("numpy") / nsPerPath(b);
}
