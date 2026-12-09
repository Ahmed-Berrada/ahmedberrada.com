import { describe, expect, it } from "vitest";
import { nsPerPath, pricerRun, vsNumpy } from "./pricer";

describe("pricer benchmark", () => {
  it("gives the per-path times the repository's README publishes", () => {
    expect(nsPerPath("pythonLoop").toFixed(0)).toBe("718");
    expect(nsPerPath("numpy").toFixed(1)).toBe("29.6");
    expect(nsPerPath("cupy").toFixed(2)).toBe("1.35");
    expect(nsPerPath("numbaCuda").toFixed(2)).toBe("0.84");
  });

  it("gives the speed-ups against NumPy the README publishes", () => {
    expect(Math.round(vsNumpy("cupy"))).toBe(22);
    expect(Math.round(vsNumpy("numbaCuda"))).toBe(35);
  });

  it("names the machine of the run", () => {
    expect(pricerRun.machine.gpu).toMatch(/RTX 4050/);
    expect(pricerRun.date).toBe("2026-12-09");
  });
});
