import { crc32mpeg2 } from "../crc";
import type { Trade } from "./engine";
import { OrderFlow } from "./flow";

/** The demo's seed and length: what the page shows and what the reference hash below was computed from. */
export const REPLAY_SEED = 2027;
export const REPLAY_ORDERS = 3_000;
/** State hash of that run, pinned by replay.test.ts. Any change to the engine or the flow that alters one trade or one resting level changes it. */
export const REPLAY_REFERENCE = 0xdd0ee137;

export interface Replay {
  /** CRC-32/MPEG-2 over every trade, in order, then the whole resting book. */
  hash: number;
  trades: number;
  resting: number;
  ms: number;
}

/** Runs the seeded flow from an empty book and digests everything it produced: same seed, same hash, on any machine. */
export function replay(seed = REPLAY_SEED, orders = REPLAY_ORDERS): Replay {
  const t0 = performance.now();
  const flow = new OrderFlow(seed);
  const trades: Trade[] = [];
  flow.step(orders, trades);
  const ms = performance.now() - t0;

  const { bids, asks } = flow.book.depth(Infinity);
  const words: number[] = [];
  for (const t of trades) words.push(t.price, t.qty, t.makerId, t.takerId, t.aggressor === "buy" ? 1 : 2);
  for (const side of [bids, asks]) {
    words.push(side.length);
    for (const l of side) words.push(l.price, l.qty, l.orders);
  }
  // integers only (ticks, quantities, ids), written as 4 big-endian bytes each
  const bytes = new Uint8Array(words.length * 4);
  words.forEach((w, i) => new DataView(bytes.buffer).setUint32(i * 4, w >>> 0));
  return { hash: crc32mpeg2(bytes), trades: trades.length, resting: flow.book.size(), ms };
}

export const hex32 = (n: number) => `0x${n.toString(16).toUpperCase().padStart(8, "0")}`;
