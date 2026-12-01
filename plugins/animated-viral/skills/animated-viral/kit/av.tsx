// ANIMATED VIRAL building blocks (see the animated-viral skill, SKILL.md).
// 1080x1920 @ 30 fps. Everything is drawn in code (SVG/CSS) so each piece can be animated on its word.
// Font: Plus Jakarta Sans (Google Fonts, OFL) as the free stand-in for the geometric sans (Gilroy-like) of the references.
import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, Img } from "remotion";
import { loadFont } from "@remotion/google-fonts/Figtree";

// Figtree (Google Fonts, OFL): the geometric sans of the references.
const figtree = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["latin", "latin-ext"] });
export const SANS = `${figtree.fontFamily}, "Gilroy", "Montserrat", "Helvetica Neue", sans-serif`;
export const SERIF_BOOK = `"Times New Roman", "Georgia", serif`; // only inside documents (Bible pages, edicts, newspapers)

/* ---------- Tokens (measured on the reference frames) ---------- */
export const C = {
  white: "#FFFFFF",
  grey: "#7A7D84", // caption words that are not the current one
  boxStroke: "#3A74DF",
  boxFill: "rgba(42,92,210,0.28)",
  handle: "#297DF9",
  gold: "#FFD27A",
  goldDeep: "#F2C26B",
  pill: "rgba(28,26,30,0.82)",
  danger: "#E84A3C",
  ice: "#BFE3FF",
  stampRed: "#D62B2B",
  stampGreen: "#2E9B4F",
  cream: "#F1E6CC",
  paper: "#E8DCC0",
  marker: "#F5D547",
  night: ["#0B1026", "#141B3A", "#2A2F5A"],
  sunset: ["#2A1E4A", "#6B3A6E", "#D9734E", "#F6B26B"],
  parchment: ["#1E130B", "#3A2618", "#6B4A2E"],
  velvet: ["#3A060B", "#7A0F14"],
  teal: ["#0E1A22", "#1E3440", "#35596A"],
  follow: "#2D7CF6",
  following: "#3A3A3C",
};
export const FPS = 30;
export const f = (s: number) => Math.round(s * FPS);
export const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
export const outCubic = Easing.bezier(0.33, 1, 0.68, 1);
export const outBack = Easing.bezier(0.34, 1.45, 0.64, 1); // light overshoot, used for pops and the CTA logo
export const inOut = Easing.inOut(Easing.cubic);
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const prog = (frame: number, at: number, len = 8, easing = outExpo) =>
  interpolate(frame, [at, at + len], [0, 1], { ...clamp, easing });
const fade = (frame: number, at: number, out?: number, inLen = 6, outLen = 6) =>
  Math.min(prog(frame, at, inLen, outCubic), out === undefined ? 1 : interpolate(frame, [out - outLen, out], [1, 0], clamp));

/** Spanish number format as the references write it: 1.006 · 4.300 · 1,5. Years never get a separator (pass group=false). */
export const fmtES = (n: number, decimals = 0, group = true) => {
  const fixed = Math.abs(n).toFixed(decimals);
  const [int, dec] = fixed.split(".");
  const g = group && int.length >= 4 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : int;
  return (n < 0 ? "−" : "") + g + (dec ? "," + dec : "");
};

/* ---------- Texture: always on ---------- */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.09 }) => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 2) % 8;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity }}>
      <svg width="1080" height="1920">
        <filter id={`g${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="1080" height="1920" filter={`url(#g${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};
export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.65 }) => (
  <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(ellipse 75% 60% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,${strength}) 100%)` }} />
);
/** Use on every scene: grain + vignette. */
export const Finish: React.FC<{ vignette?: number; grain?: number }> = ({ vignette = 0.6, grain = 0.09 }) => (
  <>
    <Vignette strength={vignette} />
    <Grain opacity={grain} />
  </>
);

/* ---------- Backgrounds (each reel picks ONE key and keeps it) ---------- */
export const GradientBg: React.FC<{ stops: string[]; angle?: number }> = ({ stops, angle = 180 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(${angle}deg, ${stops.join(", ")})` }} />
);
export const NightSky: React.FC<{ stars?: number; drift?: number }> = ({ stars = 140, drift = 0.15 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <GradientBg stops={C.night} />
      <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: stars }).map((_, i) => {
          const x = random(`sx${i}`) * 1080;
          const y = (random(`sy${i}`) * 1500 + frame * drift * (0.3 + random(`sd${i}`))) % 1500;
          const r = 0.6 + random(`sr${i}`) * 1.8;
          const tw = 0.45 + 0.55 * Math.abs(Math.sin(frame / (12 + random(`st${i}`) * 30) + i));
          return <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={tw * (0.35 + random(`so${i}`) * 0.6)} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};
/** Soft hills/horizon silhouette for "breath" shots (Background + Text). */
export const Hills: React.FC<{ y?: number; color?: string; color2?: string }> = ({ y = 1250, color = "#2B2140", color2 = "#1A1428" }) => (
  <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
    <path d={`M0 ${y} C 260 ${y - 120}, 520 ${y - 40}, 760 ${y - 110} S 1080 ${y - 60}, 1080 ${y - 60} V1920 H0Z`} fill={color} />
    <path d={`M0 ${y + 120} C 300 ${y + 40}, 640 ${y + 160}, 1080 ${y + 60} V1920 H0Z`} fill={color2} />
  </svg>
);
/** Volumetric light beams (window light, cell light, "revelation" beams). */
export const LightBeams: React.FC<{ x?: number; y?: number; angle?: number; spread?: number; n?: number; color?: string; opacity?: number }> = ({
  x = 900, y = -100, angle = 28, spread = 18, n = 4, color = "255,240,200", opacity = 0.16,
}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
      {Array.from({ length: n }).map((_, i) => {
        const a = angle + (i - (n - 1) / 2) * (spread / n);
        const w = 70 + random(`bw${i}`) * 90;
        const o = opacity * (0.6 + 0.4 * Math.sin(frame / 40 + i * 1.7));
        return (
          <div key={i} style={{ position: "absolute", left: x - w / 2, top: y, width: w, height: 2600, transformOrigin: "50% 0", transform: `rotate(${a}deg)`,
            background: `linear-gradient(180deg, rgba(${color},${o}) 0%, rgba(${color},0) 85%)`, filter: "blur(18px)" }} />
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------- Camera: the edit is one continuous world, the camera moves inside it ---------- */
export type CamKey = { at: number; scale?: number; x?: number; y?: number; rot?: number };
/** Keyframed push/pan. x,y are the point of the 1080x1920 world that sits at the centre of the screen. */
export const Camera: React.FC<{ keys: CamKey[]; children: React.ReactNode; easing?: (t: number) => number }> = ({ keys, children, easing = inOut }) => {
  const frame = useCurrentFrame();
  const ats = keys.map((k) => k.at);
  const pick = (k: keyof CamKey, d: number) => {
    const vals = keys.map((kk) => (kk[k] as number | undefined) ?? d);
    if (keys.length === 1) return vals[0];
    return interpolate(frame, ats, vals, { ...clamp, easing });
  };
  const s = pick("scale", 1), cx = pick("x", 540), cy = pick("y", 960), r = pick("rot", 0);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(540px,960px) scale(${s}) rotate(${r}deg) translate(${-cx}px,${-cy}px)` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
/** Slow constant push used on every still beat (1.0 → 1.06 over the beat). */
export const Push: React.FC<{ from: number; to: number; s0?: number; s1?: number; ox?: number; oy?: number; children: React.ReactNode }> = ({ from, to, s0 = 1, s1 = 1.06, ox = 540, oy = 960, children }) => {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [from, to], [s0, s1], clamp);
  return <AbsoluteFill style={{ transformOrigin: `${ox}px ${oy}px`, transform: `scale(${s})` }}>{children}</AbsoluteFill>;
};

/* ---------- Caption: karaoke that accumulates, current word white, the rest grey, key word in a selection box ---------- */
export type CWord = { text: string; at: number; box?: boolean };
/**
 * One phrase (1–2 lines, ≤7 words). Words appear on their onset (never before), the latest spoken word is white Bold,
 * earlier words fade to grey Medium in ~3 f. `box` words get the design-app selection box ~2 f after their onset.
 * The whole phrase disappears on `out` (hard, 2 f fade), and the next phrase starts empty.
 */
export const Caption: React.FC<{ words: CWord[]; out: number; y?: number; size?: number; maxWidth?: number }> = ({ words, out, y = 290, size = 60, maxWidth = 860 }) => {
  const frame = useCurrentFrame();
  if (frame < words[0].at || frame >= out) return null;
  const o = interpolate(frame, [out - 2, out], [1, 0], clamp);
  let current = -1;
  words.forEach((w, i) => { if (frame >= w.at) current = i; });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ maxWidth, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: size * 0.26, rowGap: size * 0.02, fontFamily: SANS, fontSize: size, lineHeight: 1.12, letterSpacing: "-0.01em", textAlign: "center" }}>
        {words.map((w, i) => {
          const shown = frame >= w.at;
          const isCur = i === current;
          const nextAt = words[i + 1]?.at ?? out;
          const g = isCur ? 0 : interpolate(frame, [nextAt, nextAt + 3], [0, 1], clamp);
          const color = w.box ? C.white : `rgb(${Math.round(255 - (255 - 122) * g)},${Math.round(255 - (255 - 125) * g)},${Math.round(255 - (255 - 132) * g)})`;
          return (
            <span key={i} style={{ position: "relative", visibility: shown ? "visible" : "hidden", color, fontWeight: isCur || w.box ? 700 : 600, textShadow: "0 2px 14px rgba(0,0,0,0.45)" }}>
              {w.box && shown ? <SelectionBox at={w.at + 2} /> : null}
              <span style={{ position: "relative" }}>{w.text}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
};
/** The signature: blue outline + translucent blue fill + two round handles (top-left, bottom-right). */
export const SelectionBox: React.FC<{ at: number; padX?: number; padY?: number }> = ({ at, padX = 10, padY = 4 }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 4, outCubic);
  const handle = (pos: React.CSSProperties) => (
    <div style={{ position: "absolute", width: 14, height: 14, borderRadius: 7, background: C.handle, border: "2px solid #fff", transform: `scale(${p})`, ...pos }} />
  );
  return (
    <div style={{ position: "absolute", left: -padX, right: -padX, top: -padY, bottom: -padY, opacity: p }}>
      <div style={{ position: "absolute", inset: 0, background: C.boxFill, border: `3px solid ${C.boxStroke}`, borderRadius: 2 }} />
      {handle({ left: -8, top: -8 })}
      {handle({ right: -8, bottom: -8 })}
    </div>
  );
};
/** Helper: turn timed words ({text,startMs}) into phrases of ≤maxWords, breaking after punctuation. */
export const toPhrases = (ws: { text: string; startMs: number; endMs: number }[], boxes: string[] = [], maxWords = 6): { words: CWord[]; out: number }[] => {
  const out: { words: CWord[]; out: number }[] = [];
  let cur: CWord[] = [];
  ws.forEach((w, i) => {
    cur.push({ text: w.text, at: Math.round((w.startMs / 1000) * FPS), box: boxes.includes(w.text.replace(/[¿?¡!.,:;«»"]/g, "").toLowerCase()) });
    const brk = /[.?!:;,]$/.test(w.text) || cur.length >= maxWords || i === ws.length - 1;
    if (brk) {
      const next = ws[i + 1];
      const end = next ? Math.round((next.startMs / 1000) * FPS) : Math.round((w.endMs / 1000) * FPS) + 10;
      out.push({ words: cur, out: end });
      cur = [];
    }
  });
  return out;
};

/* ---------- Numbers + Counters ---------- */
/** Dark pill with a big gold number + small unit. Counts from `from` to `to` over `count` frames (0 = no count). */
export const NumberBadge: React.FC<{
  at: number; out?: number; to: number; from?: number; count?: number; unit?: string; prefix?: string; decimals?: number;
  x?: number; y?: number; size?: number; tone?: "gold" | "danger" | "ice"; pill?: boolean; year?: boolean;
}> = ({ at, out, to, from, count = 0, unit, prefix = "", decimals = 0, x = 540, y = 1300, size = 120, tone = "gold", pill = true, year = false }) => {
  const frame = useCurrentFrame();
  if (frame < at || (out !== undefined && frame >= out)) return null;
  const p = prog(frame, at, 7, outBack);
  const v = count > 0 ? interpolate(frame, [at, at + count], [from ?? 0, to], { ...clamp, easing: outCubic }) : to;
  const col = tone === "gold" ? C.gold : tone === "danger" ? C.danger : C.ice;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${0.85 + 0.15 * p})`, opacity: fade(frame, at, out, 5, 5) }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: size * 0.12, padding: pill ? `${size * 0.12}px ${size * 0.28}px` : 0, borderRadius: 14, background: pill ? C.pill : "transparent", fontFamily: SANS }}>
        <span style={{ fontSize: size, fontWeight: 800, color: col, textShadow: `0 0 ${size * 0.35}px ${col}88`, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em" }}>
          {prefix}{fmtES(v, decimals, !year)}
        </span>
        {unit ? <span style={{ fontSize: size * 0.4, fontWeight: 700, color: col }}>{unit}</span> : null}
      </div>
    </div>
  );
};
/** Clock-style countdown "59:58 h" → turns red under `dangerBelow` seconds. */
export const Countdown: React.FC<{ at: number; out?: number; fromSec: number; toSec: number; len: number; x?: number; y?: number; size?: number; dangerBelow?: number }> = ({
  at, out, fromSec, toSec, len, x = 540, y = 900, size = 110, dangerBelow = 6 * 60,
}) => {
  const frame = useCurrentFrame();
  if (frame < at || (out !== undefined && frame >= out)) return null;
  const s = Math.round(interpolate(frame, [at, at + len], [fromSec, toSec], { ...clamp, easing: inOut }));
  const hh = Math.floor(s / 60), mm = s % 60;
  const danger = s <= dangerBelow;
  const col = danger ? C.danger : C.gold;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", opacity: fade(frame, at, out, 5, 5), fontFamily: SANS, padding: "10px 30px", borderRadius: 14, background: C.pill, display: "flex", alignItems: "baseline", gap: 10 }}>
      <span style={{ fontSize: size, fontWeight: 800, color: col, textShadow: `0 0 36px ${col}88`, fontVariantNumeric: "tabular-nums" }}>{String(hh).padStart(2, "0")}:{String(mm).padStart(2, "0")}</span>
      <span style={{ fontSize: size * 0.4, fontWeight: 700, color: col }}>h</span>
    </div>
  );
};
/** Tear-off calendar page (MAYO / 13). Flips to the next page at `flipAt`. */
export const CalendarCard: React.FC<{ at: number; out?: number; month: string; day: string | number; year?: string; x?: number; y?: number; w?: number; flipAt?: number; next?: { month: string; day: string | number; year?: string } }> = ({
  at, out, month, day, year, x = 540, y = 1050, w = 380, flipAt, next,
}) => {
  const frame = useCurrentFrame();
  if (frame < at || (out !== undefined && frame >= out)) return null;
  const p = prog(frame, at, 8, outBack);
  const flip = flipAt !== undefined && next ? prog(frame, flipAt, 10, inOut) : 0;
  const page = (m: string, d: string | number, yr?: string) => (
    <div style={{ width: w, height: w * 1.05, borderRadius: 22, background: "#fff", overflow: "hidden", boxShadow: "0 30px 70px rgba(0,0,0,0.45)", fontFamily: SANS, textAlign: "center" }}>
      <div style={{ background: "#E53935", color: "#fff", fontWeight: 800, fontSize: w * 0.15, padding: `${w * 0.05}px 0` }}>{m}</div>
      <div style={{ color: "#1B1B1B", fontWeight: 800, fontSize: w * 0.42, lineHeight: 1.2 }}>{d}</div>
      {yr ? <div style={{ color: "#555", fontWeight: 700, fontSize: w * 0.09 }}>{yr}</div> : null}
    </div>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${p}) rotate(-4deg)` }}>
      {next ? <div style={{ position: "absolute" }}>{page(next.month, next.day, next.year)}</div> : null}
      <div style={{ position: "relative", transformOrigin: "50% 0", transform: `rotateX(${flip * 100}deg) translateY(${flip * -40}px)`, opacity: 1 - flip }}>{page(month, day, year)}</div>
    </div>
  );
};
/** Objects-as-bars chart (candles, columns). values in any unit; draws a dashed reference line at `ref`. */
export const ObjectBars: React.FC<{ at: number; values: number[]; labels?: string[]; max?: number; ref?: number; refLabel?: string; x?: number; base?: number; w?: number; h?: number; stagger?: number; render?: (hPx: number, i: number) => React.ReactNode }> = ({
  at, values, labels, max, ref, refLabel, x = 90, base = 1500, w = 900, h = 700, stagger = 3, render,
}) => {
  const frame = useCurrentFrame();
  const M = max ?? Math.max(...values);
  const bw = w / values.length;
  return (
    <div style={{ position: "absolute", left: x, top: base - h, width: w, height: h }}>
      {values.map((v, i) => {
        const p = prog(frame, at + i * stagger, 12, outCubic);
        const hp = (v / M) * h * p;
        return (
          <div key={i} style={{ position: "absolute", left: i * bw + bw * 0.2, bottom: 0, width: bw * 0.6, height: hp }}>
            {render ? render(hp, i) : <Candle h={hp} w={bw * 0.6} />}
            {labels?.[i] && p > 0.9 ? <div style={{ position: "absolute", bottom: hp + 46, left: "50%", transform: "translateX(-50%)", fontFamily: SANS, fontWeight: 700, fontSize: 22, color: C.gold, whiteSpace: "nowrap" }}>{labels[i]}</div> : null}
          </div>
        );
      })}
      {ref !== undefined ? (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: (ref / M) * h, borderTop: `3px dashed ${C.gold}`, opacity: prog(frame, at + values.length * stagger, 10) * 0.9 }}>
          {refLabel ? <span style={{ position: "absolute", left: 0, top: -34, fontFamily: SANS, fontWeight: 700, fontSize: 20, color: C.gold }}>{refLabel}</span> : null}
        </div>
      ) : null}
    </div>
  );
};
export const Candle: React.FC<{ h: number; w: number; lit?: boolean }> = ({ h, w, lit = true }) => {
  const frame = useCurrentFrame();
  const fl = 1 + 0.08 * Math.sin(frame / 3 + w);
  return (
    <div style={{ position: "absolute", bottom: 0, width: w, height: h, borderRadius: `${w * 0.18}px ${w * 0.18}px 4px 4px`, background: "linear-gradient(90deg,#E9DEC8,#FFF7E6 45%,#D8CBB0)" }}>
      {lit && h > 8 ? (
        <div style={{ position: "absolute", left: "50%", top: -w * 0.9, width: w * 0.5, height: w * 0.9, transform: `translateX(-50%) scaleY(${fl})`, borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%",
          background: "radial-gradient(ellipse at 50% 70%, #FFF6D0 0%, #FFC34D 55%, rgba(255,140,40,0) 100%)", boxShadow: `0 0 ${w}px ${w * 0.4}px rgba(255,190,90,0.45)` }} />
      ) : null}
    </div>
  );
};

/* ---------- Stamps + Labels ---------- */
/** Rubber stamp that slams in rotated (¿LEPRA?, FALSO, DE VERDAD, PROHIBIDO, COMPLETO). */
export const Stamp: React.FC<{ at: number; out?: number; text: string; tone?: "red" | "green"; x?: number; y?: number; size?: number; rot?: number; filled?: boolean }> = ({
  at, out, text, tone = "red", x = 540, y = 1100, size = 92, rot = -10, filled = true,
}) => {
  const frame = useCurrentFrame();
  if (frame < at || (out !== undefined && frame >= out)) return null;
  const p = prog(frame, at, 5, Easing.in(Easing.cubic)); // falls fast and lands
  const s = interpolate(p, [0, 1], [2.2, 1]);
  const shake = frame - at < 9 && frame - at >= 5 ? Math.sin((frame - at) * 3) * 6 * (1 - (frame - at - 5) / 4) : 0;
  const col = tone === "red" ? C.stampRed : C.stampGreen;
  return (
    <div style={{ position: "absolute", left: x + shake, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`, opacity: Math.min(1, p * 2) * fade(frame, at, out, 1, 5) }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: size, letterSpacing: "0.02em", textTransform: "uppercase", padding: `${size * 0.08}px ${size * 0.3}px`, borderRadius: 12,
        color: filled ? "#fff" : col, background: filled ? col : "transparent", border: `${Math.max(6, size * 0.08)}px solid ${filled ? "#fff" : col}`, boxShadow: filled ? "0 18px 40px rgba(0,0,0,0.45)" : "none" }}>
        {text}
      </div>
    </div>
  );
};
/** Small context label (place + year, citation, name tag). */
export const Label: React.FC<{ at: number; out?: number; text: string; x: number; y: number; variant?: "dark" | "cream" | "gold"; size?: number }> = ({ at, out, text, x, y, variant = "dark", size = 26 }) => {
  const frame = useCurrentFrame();
  if (frame < at || (out !== undefined && frame >= out)) return null;
  const p = prog(frame, at, 6, outCubic);
  const st: Record<string, React.CSSProperties> = {
    dark: { background: C.pill, color: "#fff" },
    cream: { background: C.cream, color: "#2A1E12" },
    gold: { background: C.pill, color: C.gold },
  };
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) translateY(${(1 - p) * 14}px)`, opacity: fade(frame, at, out, 5, 4), fontFamily: SANS, fontWeight: 700, fontSize: size, padding: `${size * 0.25}px ${size * 0.55}px`, borderRadius: 10, whiteSpace: "nowrap", ...st[variant] }}>
      {text}
    </div>
  );
};

/* ---------- Documents + Proof ---------- */
/** Paper page/scroll with lines of book serif; `hiLine` gets a marker sweep at `hiAt`, other lines dim. */
export const DocumentPage: React.FC<{ at: number; lines: string[]; hiLine?: number; hiAt?: number; hiColor?: string; cite?: string; x?: number; y?: number; w?: number; rot?: number; title?: string }> = ({
  at, lines, hiLine, hiAt, hiColor = C.marker, cite, x = 540, y = 1050, w = 860, rot = -3, title,
}) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const p = prog(frame, at, 10, outCubic);
  const hp = hiAt !== undefined ? prog(frame, hiAt, 12, inOut) : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) translateY(${(1 - p) * 60}px)`, opacity: p, width: w }}>
      <div style={{ background: `radial-gradient(ellipse at 50% 40%, #F3E9D2, ${C.paper} 60%, #CDBB93)`, padding: "56px 60px", boxShadow: "0 40px 90px rgba(0,0,0,0.55)", borderRadius: 6 }}>
        {title ? <div style={{ fontFamily: SERIF_BOOK, fontWeight: 700, fontSize: 52, color: "#5A1E14", textAlign: "center", marginBottom: 24 }}>{title}</div> : null}
        {lines.map((l, i) => (
          <div key={i} style={{ position: "relative", fontFamily: SERIF_BOOK, fontSize: 34, lineHeight: 1.45, color: "#2B2116", opacity: hiLine === undefined || hp === 0 || i === hiLine ? 1 : 1 - 0.55 * hp }}>
            {i === hiLine ? <div style={{ position: "absolute", left: -8, top: 6, bottom: 4, width: `calc(${hp * 100}% + 16px)`, background: hiColor, opacity: 0.7, mixBlendMode: "multiply" }} /> : null}
            <span style={{ position: "relative" }}>{l}</span>
          </div>
        ))}
      </div>
      {cite ? <div style={{ marginTop: 18, display: "flex", justifyContent: "center" }}><span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 26, color: "#fff", background: C.pill, padding: "6px 16px", borderRadius: 10 }}>{cite}</span></div> : null}
    </div>
  );
};

/* ---------- Maps + Lines + Diagrams ---------- */
/** Glowing route that draws node to node; each node pops with its label when the line reaches it. */
export const RouteLine: React.FC<{ at: number; pts: { x: number; y: number; label?: string; at?: number }[]; len?: number; color?: string; width?: number }> = ({
  at, pts, len = 30, color = C.goldDeep, width = 6,
}) => {
  const frame = useCurrentFrame();
  const d = pts.map((p, i) => (i === 0 ? `M${p.x} ${p.y}` : (() => { const a = pts[i - 1]; const mx = (a.x + p.x) / 2, my = Math.min(a.y, p.y) - 80; return `Q${mx} ${my} ${p.x} ${p.y}`; })())).join(" ");
  const total = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.y - pts[i].y) * 1.15, 0);
  const segAt = (i: number) => pts[i].at ?? at + Math.round((len * i) / Math.max(1, pts.length - 1));
  const lastAt = segAt(pts.length - 1);
  const p = interpolate(frame, pts.map((_, i) => segAt(i)), pts.map((_, i) => i / Math.max(1, pts.length - 1)), clamp);
  if (frame < at) return null;
  return (
    <svg width="1080" height="1920" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <defs><filter id="rlglow"><feGaussianBlur stdDeviation="8" /></filter></defs>
      <path d={d} fill="none" stroke={color} strokeWidth={width * 3} strokeLinecap="round" opacity={0.45} filter="url(#rlglow)" strokeDasharray={total} strokeDashoffset={total * (1 - p)} />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={total} strokeDashoffset={total * (1 - p)} />
      {pts.map((pt, i) => {
        const np = prog(frame, segAt(i), 8, outBack);
        return (
          <g key={i} opacity={np}>
            <circle cx={pt.x} cy={pt.y} r={16 * np} fill="#fff" filter="url(#rlglow)" />
            <circle cx={pt.x} cy={pt.y} r={9 * np} fill="#fff" />
            {pt.label ? <text x={pt.x + 20} y={pt.y - 18} fill="#fff" fontFamily={SANS} fontWeight={700} fontSize={26}>{pt.label}</text> : null}
          </g>
        );
      })}
      {frame < lastAt + 2 ? null : null}
    </svg>
  );
};

/* ---------- Light + Color transitions ---------- */
/** Revelation burst: rays + bloom grow from a point, fill the screen, then fall back (use on Dios / vida / victoria). */
export const LightBurst: React.FC<{ at: number; x?: number; y?: number; len?: number; hold?: number; color?: string; rays?: number }> = ({ at, x = 540, y = 900, len = 14, hold = 10, color = "255,244,214", rays = 16 }) => {
  const frame = useCurrentFrame();
  if (frame < at || frame > at + len + hold + 24) return null;
  const up = prog(frame, at, len, outCubic);
  const down = interpolate(frame, [at + len + hold, at + len + hold + 24], [1, 0], clamp);
  const a = up * down;
  const rot = (frame - at) * 0.4;
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, transform: `rotate(${rot}deg)` }}>
        {Array.from({ length: rays }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: -18, top: 0, width: 36, height: 1700 * up, transformOrigin: "50% 0", transform: `rotate(${(360 / rays) * i}deg)`, background: `linear-gradient(180deg, rgba(${color},${0.55 * a}), rgba(${color},0))`, filter: "blur(10px)" }} />
        ))}
      </div>
      <div style={{ position: "absolute", left: x - 900, top: y - 900, width: 1800, height: 1800, borderRadius: "50%", background: `radial-gradient(circle, rgba(${color},${a}) 0%, rgba(${color},${0.6 * a}) 18%, rgba(${color},0) 60%)`, transform: `scale(${0.2 + up})` }} />
    </AbsoluteFill>
  );
};
/** Full-frame colour wash (red for danger, white flash for explosions). */
export const ColorWash: React.FC<{ at: number; out: number; color?: string; max?: number; inLen?: number; outLen?: number; blend?: React.CSSProperties["mixBlendMode"] }> = ({ at, out, color = "#C0182A", max = 0.55, inLen = 6, outLen = 10, blend = "multiply" }) => {
  const frame = useCurrentFrame();
  if (frame < at || frame > out) return null;
  const o = Math.min(prog(frame, at, inLen, outCubic), interpolate(frame, [out - outLen, out], [1, 0], clamp)) * max;
  return <AbsoluteFill style={{ background: color, opacity: o, mixBlendMode: blend, pointerEvents: "none" }} />;
};
/** Spotlight that darkens everything except a circle (focus on the protagonist). */
export const Spotlight: React.FC<{ at: number; out?: number; x: number; y: number; r?: number; dark?: number }> = ({ at, out, x, y, r = 330, dark = 0.72 }) => {
  const frame = useCurrentFrame();
  if (frame < at || (out !== undefined && frame > out)) return null;
  const o = fade(frame, at, out, 12, 12) * dark;
  return <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(circle ${r}px at ${x}px ${y}px, rgba(0,0,0,0) 60%, rgba(0,0,0,${o}) 100%)` }} />;
};

/* ---------- Illustration helpers ---------- */
export type Hat = "none" | "zucchetto" | "mitre" | "crown" | "cardinal" | "hood" | "veil" | "chef";
/**
 * Toy-like character (the reference look): round head, dot eyes, no mouth, robe as a soft trapezoid with rim light.
 * Pose arms with `arms` (degrees from hanging down; 0 = down, 90 = sideways, 160 = up). Draw at ~420 px tall at scale 1.
 */
export const Figure: React.FC<{ x: number; y: number; scale?: number; robe?: string; robe2?: string; skin?: string; hat?: Hat; hatColor?: string; halo?: boolean; armL?: number; armR?: number; flip?: boolean; beard?: string; style?: React.CSSProperties }> = ({
  x, y, scale = 1, robe = "#F4F1EA", robe2, skin = "#E9B892", hat = "none", hatColor = "#C8102E", halo = false, armL = 8, armR = 8, flip = false, beard, style,
}) => {
  const frame = useCurrentFrame();
  const breathe = 1 + 0.008 * Math.sin(frame / 18 + x);
  const shade = robe2 ?? `color-mix(in srgb, ${robe} 70%, #000 30%)`;
  const arm = (deg: number, side: 1 | -1) => (
    <g transform={`translate(${side * 70} 175) rotate(${-side * deg})`}>
      <rect x={-17} y={0} width={34} height={150} rx={17} fill={robe} />
      <circle cx={0} cy={152} r={19} fill={skin} />
    </g>
  );
  return (
    <svg width={260 * scale} height={460 * scale} viewBox="-130 -40 260 460" style={{ position: "absolute", left: x - 130 * scale, top: y - 420 * scale, overflow: "visible", transform: `${flip ? "scaleX(-1)" : ""} scaleY(${breathe})`, transformOrigin: "50% 100%", ...style }}>
      <defs>
        <linearGradient id={`rb${x}${y}`} x1="0" x2="1"><stop offset="0" stopColor={shade} /><stop offset="0.45" stopColor={robe} /><stop offset="1" stopColor={shade} /></linearGradient>
        <radialGradient id={`sk${x}${y}`} cx="0.4" cy="0.35" r="0.7"><stop offset="0" stopColor={skin} /><stop offset="1" stopColor={`color-mix(in srgb, ${skin} 75%, #000 25%)`} /></radialGradient>
      </defs>
      {halo ? <circle cx={0} cy={58} r={78} fill="none" stroke="#F7D27A" strokeWidth={10} opacity={0.9} style={{ filter: "drop-shadow(0 0 14px #F7C86A)" }} /> : null}
      <path d="M-80 150 Q0 120 80 150 L115 420 Q0 440 -115 420 Z" fill={`url(#rb${x}${y})`} />
      {arm(armL, -1)}
      {arm(armR, 1)}
      <circle cx={0} cy={70} r={62} fill={`url(#sk${x}${y})`} />
      {beard ? <path d="M-46 92 Q0 175 46 92 Q0 118 -46 92Z" fill={beard} /> : null}
      <circle cx={-20} cy={68} r={6} fill="#2A1A12" />
      <circle cx={20} cy={68} r={6} fill="#2A1A12" />
      {hat === "zucchetto" ? <path d="M-44 28 Q0 -6 44 28 Z" fill="#fff" /> : null}
      {hat === "cardinal" ? <path d="M-46 30 Q0 -8 46 30 Z" fill={hatColor} /> : null}
      {hat === "mitre" ? <path d="M-40 20 L-30 -40 L0 -10 L30 -40 L40 20 Z" fill="#F4EBD6" stroke="#D9B45A" strokeWidth={5} /> : null}
      {hat === "crown" ? <path d="M-44 22 L-44 -14 L-22 6 L0 -22 L22 6 L44 -14 L44 22 Z" fill="#F2C26B" stroke="#B8862E" strokeWidth={3} /> : null}
      {hat === "hood" ? <path d="M-74 120 Q-80 -10 0 0 Q80 -10 74 120 Q60 40 0 30 Q-60 40 -74 120Z" fill={robe2 ?? "#6B4A2E"} /> : null}
      {hat === "veil" ? <path d="M-76 150 Q-86 -4 0 2 Q86 -4 76 150 Q60 50 0 40 Q-60 50 -76 150Z" fill={hatColor} /> : null}
      {hat === "chef" ? <path d="M-40 26 L-40 -20 Q-60 -60 -20 -56 Q0 -86 20 -56 Q60 -60 40 -20 L40 26Z" fill="#fff" /> : null}
    </svg>
  );
};
/** Crowd of silhouettes (rows of heads/shoulders), parallax-ready. */
export const Crowd: React.FC<{ y: number; rows?: number; color?: string; density?: number; seed?: string }> = ({ y, rows = 3, color = "#0D0A10", density = 14, seed = "c" }) => (
  <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
    {Array.from({ length: rows }).map((_, r) =>
      Array.from({ length: density + r * 2 }).map((__, i) => {
        const cx = (i + 0.5 + (random(`${seed}${r}${i}`) - 0.5) * 0.6) * (1080 / (density + r * 2));
        const cy = y + r * 70;
        const s = 1 + r * 0.25;
        return (
          <g key={`${r}-${i}`} transform={`translate(${cx} ${cy}) scale(${s})`} opacity={1 - r * 0.05}>
            <circle cx={0} cy={-58} r={26} fill={color} />
            <path d="M-48 40 Q-46 -28 0 -30 Q46 -28 48 40Z" fill={color} />
          </g>
        );
      }),
    )}
  </svg>
);
/** Floating dust / embers / sparks. */
export const Particles: React.FC<{ n?: number; color?: string; rise?: number; size?: number; seed?: string; area?: [number, number, number, number] }> = ({ n = 40, color = "255,220,160", rise = 0.6, size = 4, seed = "p", area = [0, 0, 1080, 1920] }) => {
  const frame = useCurrentFrame();
  const [ax, ay, aw, ah] = area;
  return (
    <svg width="1080" height="1920" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {Array.from({ length: n }).map((_, i) => {
        const x = ax + random(`${seed}x${i}`) * aw + Math.sin(frame / 30 + i) * 12;
        const y = ay + ((random(`${seed}y${i}`) * ah - frame * rise * (0.5 + random(`${seed}s${i}`))) % ah + ah) % ah;
        const o = 0.25 + 0.6 * Math.abs(Math.sin(frame / 20 + i * 2.1));
        return <circle key={i} cx={x} cy={y} r={size * (0.4 + random(`${seed}r${i}`))} fill={`rgba(${color},${o})`} />;
      })}
    </svg>
  );
};
/** Projectile with a motion trail from A to B (bullet, stone, shooting star). */
export const Projectile: React.FC<{ at: number; len: number; from: [number, number]; to: [number, number]; children?: React.ReactNode; trail?: string }> = ({ at, len, from, to, children, trail = "255,230,190" }) => {
  const frame = useCurrentFrame();
  if (frame < at || frame > at + len + 6) return null;
  const p = prog(frame, at, len, Easing.inOut(Easing.quad));
  const x = from[0] + (to[0] - from[0]) * p, y = from[1] + (to[1] - from[1]) * p;
  const ang = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  return (
    <>
      <div style={{ position: "absolute", left: x, top: y, width: 320, height: 10, transformOrigin: "100% 50%", transform: `translate(-100%,-50%) rotate(${ang}deg)`, background: `linear-gradient(90deg, rgba(${trail},0), rgba(${trail},0.8))`, filter: "blur(4px)", borderRadius: 6 }} />
      <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${ang}deg)` }}>{children ?? <div style={{ width: 70, height: 28, borderRadius: "40% 60% 60% 40%", background: "linear-gradient(180deg,#E8B062,#9A5A1E)" }} />}</div>
    </>
  );
};
/** Crosshair that closes in and locks on a target. */
export const Crosshair: React.FC<{ at: number; out?: number; x: number; y: number; size?: number; color?: string }> = ({ at, out, x, y, size = 180, color = "#FF3B30" }) => {
  const frame = useCurrentFrame();
  if (frame < at || (out !== undefined && frame >= out)) return null;
  const p = prog(frame, at, 10, outCubic);
  const s = interpolate(p, [0, 1], [2.4, 1]);
  return (
    <svg width={size * 2} height={size * 2} style={{ position: "absolute", left: x - size, top: y - size, transform: `scale(${s}) rotate(${(1 - p) * 45}deg)`, opacity: Math.min(1, p * 1.5) }} viewBox="-100 -100 200 200">
      <circle r={70} fill="none" stroke={color} strokeWidth={5} />
      <circle r={8} fill={color} />
      {[0, 90, 180, 270].map((a) => <line key={a} x1={0} y1={-95} x2={0} y2={-40} stroke={color} strokeWidth={5} transform={`rotate(${a})`} />)}
    </svg>
  );
};

/* ---------- CTA end card (brand of the account being edited, never the reference creator) ---------- */
/** CSS filter for the scene behind the end card: wrap the last scene in <div style={{filter: endCardBlur(frame, at)}}>. */
export const endCardBlur = (frame: number, at: number) => {
  const d = prog(frame, at, 10, outCubic);
  return d > 0 ? `blur(${8 * d}px) saturate(${1 - 0.4 * d})` : undefined;
};
/** `logoFit="contain"` for wordmark logos on a square (never crop or alter a brand logo). */
export const EndCard: React.FC<{ at: number; name: string; logo?: string; initials?: string; followAt?: number; ring?: string; caption?: boolean; logoFit?: "cover" | "contain" }> = ({ at, name, logo, initials = "AV", followAt, ring = "#E86A2C", logoFit = "cover" }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const dim = prog(frame, at, 10, outCubic);
  const drop = prog(frame, at + 4, 12, outBack);
  const txt = prog(frame, at + 14, 6, outCubic);
  const fAt = followAt ?? at + 30;
  const pressed = frame >= fAt;
  const press = frame >= fAt && frame < fAt + 4 ? 0.94 : 1;
  return (
    <AbsoluteFill>
      {/* No backdrop-filter: it mirrors the frame edges in renders. Blur the scene itself with endCardBlur(). */}
      <AbsoluteFill style={{ background: `rgba(10,10,14,${0.5 * dim})` }} />
      <div style={{ position: "absolute", left: 540, top: interpolate(drop, [0, 1], [-200, 1210]), transform: "translate(-50%,-50%)", width: 150, height: 150, borderRadius: 75, background: "#fff", border: `6px solid ${ring}`, boxShadow: "0 18px 40px rgba(0,0,0,0.45)", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {logo ? <Img src={logo} style={{ width: logoFit === "contain" ? "82%" : "100%", height: logoFit === "contain" ? "82%" : "100%", objectFit: logoFit }} /> : <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 54, color: "#1B1B1B" }}>{initials}</span>}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1310, textAlign: "center", opacity: txt, fontFamily: SANS }}>
        <div style={{ fontWeight: 800, fontSize: 34, color: "#fff", textShadow: "0 2px 10px rgba(0,0,0,0.5)" }}>{name}</div>
        <div style={{ display: "inline-block", marginTop: 14, padding: "6px 26px", borderRadius: 8, fontWeight: 700, fontSize: 22, color: "#fff", background: pressed ? C.following : C.follow, transform: `scale(${press})` }}>
          {pressed ? "Siguiendo" : "Seguir"}
        </div>
      </div>
    </AbsoluteFill>
  );
};
