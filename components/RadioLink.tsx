"use client";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { prng } from "@/src/lib/prng";
import { useOnScreen, usePrefersReducedMotion } from "@/src/lib/useInView";
import { fill } from "@/src/lib/format";
import { buildFrame, type Frame, type Source } from "@/src/lib/radioframe";
import type { Dict } from "@/src/content";

const hex = (n: number, w = 2) => n.toString(16).toUpperCase().padStart(w, "0");

// Scene geometry (SVG units)
const W = 640;
const H = 240;
const TRACK_Y = 98;
const MASTS = [200, 470];
const MAST_TOP = 30;
const ZC = { x: 560, y: 152 };
const CRG = { x: 262, y: 178, w: 116, h: 54 };
const CRG_IN = { x: CRG.x + CRG.w / 2, y: CRG.y };
/** Two cars of a New York subway train, drawn in profile. */
const CAR_W = 66;
const CAR_H = 30;
const TRAIN_W = CAR_W * 2 + 4;
const TRAIN_TOP = TRACK_Y - CAR_H - 5;
const LOOP_MS = 14000;
const MSG_EVERY_MS = 1700;
const TRAVEL_MS = 700;
/** How long the steam locomotive takes to cross when someone types `sl`. */
const STEAM_MS = 5200;

interface Pulse {
  source: Source;
  from: { x: number; y: number };
  via?: { x: number; y: number };
  start: number;
}

export default function RadioLink({ t }: { t: Dict["siemens"]["radio"] }) {
  const reduced = usePrefersReducedMotion();
  const [ref, onScreen] = useOnScreen<HTMLDivElement>();
  const rand = useMemo(() => prng(2025), []);
  const seqRef = useRef(1040);
  const [now, setNow] = useState(0);
  const [frame, setFrame] = useState<Frame>(() => buildFrame("CC", 1040, [0x00, 0x2f, 0x9a, 0x11, 0x04, 0x63]));
  const [revealed, setRevealed] = useState(Infinity);
  const [hover, setHover] = useState<number | null>(null);
  const [typed, setTyped] = useState<number[] | null>(null);
  const pulse = useRef<Pulse | null>(null);
  /** What the render reads: a copy of `pulse`, updated with the clock. */
  const [p, setPulse] = useState<Pulse | null>(null);
  const lastTyped = useRef(-Infinity);
  const nextMsg = useRef(0);

  const trainX = (t: number) => 16 + ((t % LOOP_MS) / LOOP_MS) * (W - 32 - TRAIN_W);
  const [steam, setSteam] = useState(false);
  const steamTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(steamTimer.current), []);

  // Animation clock + automatic messages
  useEffect(() => {
    // With reduced motion nothing moves, so there is no clock to run: frames come only from the field.
    if (!onScreen || reduced) return;
    let raf = 0;
    const t0 = performance.now() - now;
    const tick = (wall: number) => {
      const t = wall - t0;
      setNow(t);
      if (t >= nextMsg.current && wall - lastTyped.current > 4000) {
        nextMsg.current = t + MSG_EVERY_MS;
        const r = rand();
        const source: Source = r < 0.5 ? "CC" : r < 0.8 ? "ZC" : "WRG";
        const tx = trainX(t);
        const mast = MASTS.reduce((a, b) => (Math.abs(b - tx) < Math.abs(a - tx) ? b : a));
        pulse.current =
          source === "CC"
            ? { source, from: { x: tx + TRAIN_W / 2, y: TRAIN_TOP }, via: { x: mast, y: MAST_TOP }, start: t }
            : source === "ZC"
              ? { source, from: { x: ZC.x, y: ZC.y }, start: t }
              : { source, from: { x: mast, y: MAST_TOP }, start: t };
      }
      const p = pulse.current;
      if (p && t - p.start >= TRAVEL_MS) {
        pulse.current = null;
        const len = 5 + Math.floor(rand() * 6);
        const payload = Array.from({ length: len }, () => Math.floor(rand() * 256));
        seqRef.current = (seqRef.current + 1) & 0xffff;
        setHover(null);
        setFrame(buildFrame(p.source, seqRef.current, payload));
        setRevealed(0);
      }
      setPulse(pulse.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- clock resumes from `now`
  }, [onScreen, reduced, rand]);

  // Bytes appear left to right, like a frame on the wire.
  useEffect(() => {
    if (reduced || revealed >= frame.bytes.length) return;
    const id = setTimeout(() => setRevealed((r) => r + 1), 18);
    return () => clearTimeout(id);
  }, [revealed, frame, reduced]);

  /** The field writes the payload; the CRC follows every byte. ASCII only, at most 12 bytes. */
  const onPayload = (value: string) => {
    const next = Array.from(value, (c) => c.charCodeAt(0))
      .filter((c) => c < 128)
      .slice(0, 12);
    lastTyped.current = performance.now();
    pulse.current = null;
    setPulse(null);
    setHover(null);
    setTyped(next);
    seqRef.current = (seqRef.current + 1) & 0xffff;
    setFrame(buildFrame("you", seqRef.current, next));
    setRevealed(Infinity);
    // A wink for anyone who has typed `sl` instead of `ls`: a steam locomotive crosses the scene.
    if (value.trim().toLowerCase() === "sl" && !reduced) {
      setSteam(true);
      window.clearTimeout(steamTimer.current);
      steamTimer.current = window.setTimeout(() => setSteam(false), STEAM_MS);
    }
  };

  const tx = reduced ? 250 : trainX(now);
  let dot: { x: number; y: number } | null = null;
  let ripple = 0;
  if (p) {
    const k = Math.min(1, (now - p.start) / TRAVEL_MS);
    ripple = k;
    const a = p.from;
    const pts = p.via ? [a, p.via, CRG_IN] : [a, CRG_IN];
    const seg = k * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(seg));
    const f = seg - i;
    dot = { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f };
  }

  // A new frame can be shorter than the byte under the pointer: ignore a hover index the frame no longer has.
  const h = hover !== null && hover < frame.bytes.length ? hover : null;
  const hoverField = h !== null ? (frame.fields.find((f) => h >= f.from && h < f.to) ?? null) : null;
  const shown = reduced ? frame.bytes.length : Math.min(revealed, frame.bytes.length);
  const verified = shown >= frame.bytes.length;

  return (
    <div ref={ref} className="overflow-hidden rounded-[6px] border border-line-2 bg-sheet">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 font-mono text-xs">
        <span className="text-ink-2">
          {t.title}
          <span className="hidden sm:inline">{t.titleLong}</span>
        </span>
        <span className="text-muted">{t.simulated}</span>
      </div>

      {/* The scene is a size container, so the sl locomotive can start exactly at its right edge. */}
      <div className="scroll-x relative overflow-x-auto [--scroll-bg:var(--sheet)] [container-type:inline-size] sm:overflow-visible">
      {/* Below sm the scene keeps 600 units of width and scrolls, rather than shrinking its labels to 5 px. */}
      <svg viewBox={`0 0 ${W} ${H}`} className="radio-scene block h-auto max-h-[300px] w-full min-w-[600px] sm:min-w-0" role="img" aria-label={t.aria}>
        {/* track */}
        <line x1="16" x2="624" y1={TRACK_Y} y2={TRACK_Y} stroke="var(--ink-2)" strokeWidth="1.5" />
        {Array.from({ length: 39 }, (_, i) => (
          <line key={i} x1={20 + i * 16} x2={20 + i * 16} y1={TRACK_Y - 3} y2={TRACK_Y + 3} stroke="var(--line-2)" />
        ))}

        {/* trackside radios (WRG) */}
        {MASTS.map((m) => (
          <g key={m}>
            <line x1={m} x2={m} y1={MAST_TOP} y2={TRACK_Y - 4} stroke="var(--ink-2)" strokeDasharray="3 3" />
            <path d={`M${m - 7},${MAST_TOP + 8} L${m},${MAST_TOP - 6} L${m + 7},${MAST_TOP + 8}`} fill="none" stroke="var(--ink-2)" strokeDasharray="3 2" />
            <text className="rl-label" x={m + 11} y={MAST_TOP - 2} fontSize="11" fontWeight="600" fontFamily="var(--font-martian)" fill="var(--ink-2)">WRG</text>
            <text className="rl-note" x={m + 11} y={MAST_TOP + 11} fontSize="9.5" fontFamily="var(--font-martian)" fill="var(--muted)">{t.labels.wrg}</text>
          </g>
        ))}

        {/* the train: two subway cars, onboard computer (CC) */}
        <g transform={`translate(${tx},${TRAIN_TOP})`} className="transition-opacity duration-300" opacity={steam ? 0 : 1}>
          <text className="rl-label" x="0" y="-16" fontSize="11" fontWeight="600" fontFamily="var(--font-martian)" fill="var(--ink-2)">CC</text>
          <text className="rl-note" x="0" y="-5" fontSize="9.5" fontFamily="var(--font-martian)" fill="var(--muted)">{t.labels.cc}</text>
          <SubwayCar x={0} />
          <line x1={CAR_W} x2={CAR_W + 4} y1={CAR_H - 8} y2={CAR_H - 8} stroke="var(--ink)" strokeWidth="2" />
          <SubwayCar x={CAR_W + 4} front />
        </g>
        {p?.source === "CC" && ripple < 1 && (
          <circle cx={p.from.x} cy={p.from.y} r={6 + ripple * 26} fill="none" stroke="var(--ink)" strokeOpacity={1 - ripple} />
        )}

        {/* zone controller */}
        <rect x={ZC.x - 30} y={ZC.y - 15} width="60" height="30" rx="4" fill="var(--sheet)" stroke="var(--ink-2)" strokeDasharray="4 2" />
        <text className="rl-label" x={ZC.x} y={ZC.y + 4} textAnchor="middle" fontSize="12" fontWeight="600" fontFamily="var(--font-martian)" fill="var(--ink-2)">ZC</text>
        <text className="rl-note" x={ZC.x} y={ZC.y + 30} textAnchor="middle" fontSize="9.5" fontFamily="var(--font-martian)" fill="var(--muted)">{t.labels.zc}</text>

        {/* links to the CRG */}
        <path d={`M${ZC.x - 30},${ZC.y} C${ZC.x - 130},${ZC.y} ${CRG_IN.x + 60},${CRG.y - 30} ${CRG_IN.x},${CRG.y}`} fill="none" stroke="var(--line-2)" />
        {MASTS.map((m) => (
          <path key={m} d={`M${m},${TRACK_Y + 4} C${m},${TRACK_Y + 50} ${CRG_IN.x},${CRG.y - 40} ${CRG_IN.x},${CRG.y}`} fill="none" stroke="var(--line-2)" />
        ))}

        {/* CRG: the real software under test */}
        <rect x={CRG.x} y={CRG.y} width={CRG.w} height={CRG.h} rx="5" fill="var(--ink)" />
        <text className="rl-title" x={CRG.x + 12} y={CRG.y + 18} fontSize="13" fontWeight="600" fontFamily="var(--font-instrument)" fill="var(--ground)">CRG</text>
        <text className="rl-sub" x={CRG.x + 12} y={CRG.y + 33} fontSize="10" fontFamily="var(--font-martian)" fill="var(--ground)" opacity="0.9">{t.labels.crg}</text>
        <text className="rl-sub" x={CRG.x + 12} y={CRG.y + 46} fontSize="10" fontFamily="var(--font-martian)" fill="var(--ground)" opacity="0.7">{t.crgSub}</text>
        {verified && (
          <circle cx={CRG.x + CRG.w - 14} cy={CRG.y + 14} r="4" fill="var(--accent)" />
        )}

        {dot && <circle cx={dot.x} cy={dot.y} r="5" fill="var(--accent)" stroke="var(--ink)" strokeWidth="1.5" />}
      </svg>
      {steam && (
        <pre aria-hidden className="sl-steam pointer-events-none absolute left-0 font-mono text-[12px] leading-[1.05] text-ink sm:text-[12px]">
          {STEAM_LOCO}
        </pre>
      )}
      </div>

      {/* The frame, byte by byte */}
      <div className="border-t border-line px-4 pt-4 pb-3">
        <ByteStrip frame={frame} hover={h} shown={shown} verified={verified} labels={t.fields} onHover={setHover} />

        <p className="mt-3 min-h-[52px] font-mono text-[12px] text-ink-2 sm:min-h-5">
          {h !== null && hoverField
            ? fill(t.hover, {
                i: h,
                field: t.fields[hoverField.id],
                hex: `0x${hex(frame.bytes[h])}${frame.bytes[h] >= 32 && frame.bytes[h] < 127 ? ` '${String.fromCharCode(frame.bytes[h])}'` : ""}`,
              })
            : fill(t.status, {
                source: t.source[frame.source],
                meaning: t.meaning[frame.source],
                seq: frame.seq,
                n: frame.payload.length,
                crc: `0x${hex(frame.crc, 8)}`,
                state: verified ? t.verified : t.pending,
              })}
        </p>
        <label className="mt-3 flex items-center gap-3 font-mono text-[12px] text-ink-2">
          <span className="shrink-0">{t.inputLabel}</span>
          <input
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={12}
            value={typed ? String.fromCharCode(...typed) : ""}
            onChange={(e) => onPayload(e.target.value)}
            placeholder={t.placeholder}
            className="min-h-9 w-full max-w-[16rem] rounded-[3px] border border-line-2 bg-ground px-2 font-mono text-[13px] text-ink placeholder:text-muted focus:border-ink"
          />
        </label>
        {/* Announce only frames the visitor wrote, not the automatic stream. */}
        <p role="status" className="sr-only">
          {frame.source === "you" ? fill(t.announce, { crc: `0x${hex(frame.crc, 8)}` }) : ""}
        </p>
      </div>
      <p className="border-t border-line bg-sunken px-4 py-2 text-[13px] text-muted">
        {frame.source === "you" ? t.typed : t.idle} {t.illustrative}
      </p>
    </div>
  );
}

interface ByteStripProps {
  frame: Frame;
  hover: number | null;
  shown: number;
  verified: boolean;
  labels: Dict["siemens"]["radio"]["fields"];
  onHover: (i: number | null) => void;
}

/**
 * The frame, byte by byte. Memoised: the scene above re-renders on every animation frame, this strip only when
 * the frame, the reveal or the hovered byte changes.
 */
const ByteStrip = memo(function ByteStrip({ frame, hover, shown, verified, labels, onHover }: ByteStripProps) {
  const hoverField = hover !== null ? frame.fields.find((f) => hover >= f.from && hover < f.to) : undefined;
  return (
    // Reserve three rows on phones: payloads vary in length, and the panel must not change height.
    <div className="flex min-h-[150px] flex-wrap content-start gap-y-3 sm:min-h-0" onMouseLeave={() => onHover(null)}>
      {frame.fields.map((f) => (
        <div key={f.id} className="mr-2">
          <div className="flex">
            {frame.bytes.slice(f.from, f.to).map((b, j) => {
              const i = f.from + j;
              const isPayload = f.id === "payload";
              const isCrc = f.id === "crc";
              return (
                <span
                  key={i}
                  onMouseEnter={() => onHover(i)}
                  className={`w-[22px] text-center font-mono text-[12px] leading-6 tabular transition-colors duration-150 ${
                    hover === i ? "bg-ink text-ground" : isCrc && verified ? "bg-accent text-on-accent" : isPayload ? "bg-sunken" : ""
                  } ${i < shown ? "opacity-100" : "opacity-0"}`}
                >
                  {hex(b)}
                </span>
              );
            })}
          </div>
          <p className={`mt-0.5 font-mono text-[12px] ${hoverField === f ? "text-ink" : "text-muted"}`}>{labels[f.id]}</p>
        </div>
      ))}
    </div>
  );
});

/** One subway car in profile: windows, doors with their own windows, wheels; the front car carries the line's badge. */
function SubwayCar({ x, front = false }: { x: number; front?: boolean }) {
  const win = "var(--ink-2)";
  return (
    <g transform={`translate(${x},0)`}>
      <rect width={CAR_W} height={CAR_H} rx="6" fill="var(--sheet)" stroke="var(--ink)" strokeWidth="1.4" strokeDasharray="5 2" />
      {[6, 28].map((wx) => (
        <rect key={wx} x={wx} y="7" width="9" height="8" rx="1" fill={win} fillOpacity="0.55" />
      ))}
      {!front && <rect x="50" y="7" width="9" height="8" rx="1" fill={win} fillOpacity="0.55" />}
      {[17, 39].map((dx) => (
        <g key={dx}>
          <rect x={dx} y="5" width="9" height="23" rx="1" fill="none" stroke={win} />
          <rect x={dx + 2} y="8" width="5" height="7" fill={win} fillOpacity="0.4" />
        </g>
      ))}
      {front && (
        <>
          {/* the round line badge, as on New York's trains */}
          <circle cx="56" cy="11" r="6" fill="var(--ink)" />
          <text x="56" y="14" textAnchor="middle" fontSize="8.5" fontWeight="700" fontFamily="var(--font-instrument)" fill="var(--ground)">G</text>
          <rect x={CAR_W - 4} y="21" width="3" height="4" fill="var(--accent)" />
        </>
      )}
      {[10, 21, 45, 56].map((wx) => (
        <circle key={wx} cx={wx} cy={CAR_H + 2.5} r="2.6" fill="var(--sheet)" stroke="var(--ink)" strokeWidth="1.2" />
      ))}
    </g>
  );
}

/** An original little steam locomotive for the `sl` wink (not the one from the sl program). */
const STEAM_LOCO = String.raw`          (@@) (  ) (@)
         (   )
     ___  ||   ______
 ___|___|_||__|  []  |
|          |  |      |
|__________|__|______|
 (O) (O) (O)   (O)(O)`;
