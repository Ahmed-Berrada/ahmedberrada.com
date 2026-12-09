import { describe, expect, it } from "vitest";
import { REPLAY_ORDERS, REPLAY_REFERENCE, REPLAY_SEED, hex32, replay } from "./replay";

describe("order book replay", () => {
  it("gives the reference state hash for the demo's seed", () => {
    expect(hex32(replay(REPLAY_SEED, REPLAY_ORDERS).hash)).toBe(hex32(REPLAY_REFERENCE));
  });

  it("gives the same hash every time, and another for another seed or length", () => {
    const a = replay();
    expect(replay().hash).toBe(a.hash);
    expect(replay(REPLAY_SEED + 1).hash).not.toBe(a.hash);
    expect(replay(REPLAY_SEED, REPLAY_ORDERS + 1).hash).not.toBe(a.hash);
  });

  it("digests a run that traded and left orders resting", () => {
    const r = replay();
    // the counters the demo shows after its warm-up
    expect(r.trades).toBe(847);
    expect(r.resting).toBe(624);
  });
});
