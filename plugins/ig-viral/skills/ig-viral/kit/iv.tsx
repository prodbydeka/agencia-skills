// IG VIRAL building blocks (see .claude/skills/ig-viral/SKILL.md).
// Fonts: Creato Display 400–900 (primary, public/fonts/ig-viral/; Inter Tight only as a CSS fallback)
// + Apple Garamond Italic (secondary, copied from ~/Library/Fonts).
import React from "react";
import { AbsoluteFill, Easing, cancelRender, continueRender, delayRender, interpolate, interpolateColors, random, staticFile, useCurrentFrame } from "remotion";
import { loadFont as loadInterTight } from "@remotion/google-fonts/InterTight";
import { loadFont as loadEBGaramond } from "@remotion/google-fonts/EBGaramond";

const fallback = loadInterTight("normal", { weights: ["400", "500", "700"], subsets: ["latin", "latin-ext"] });
// Free stand-in for Apple Garamond (Apple's font can't be redistributed; it is used when its files are in public/fonts/ig-viral/).
const garamondFree = loadEBGaramond("italic", { weights: ["400"], subsets: ["latin", "latin-ext"] });
loadEBGaramond("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] });

/* ---------- Fonts ---------- */
const FONT_FILES: { family: string; file: string; style: string; weight: string; optional?: boolean }[] = [
  { family: "IV Garamond", file: "AppleGaramond-Italic.ttf", style: "italic", weight: "400", optional: true },
  { family: "IV Garamond", file: "AppleGaramond.ttf", style: "normal", weight: "400", optional: true },
  { family: "IV Garamond", file: "AppleGaramond-BoldItalic.ttf", style: "italic", weight: "700", optional: true },
  // Creato Display (SIL OFL, Anugrah Pasau): downloaded from DaFont 2026-11-29.
  { family: "IV Creato", file: "CreatoDisplay-Regular.otf", style: "normal", weight: "400" },
  { family: "IV Creato", file: "CreatoDisplay-Medium.otf", style: "normal", weight: "500" },
  { family: "IV Creato", file: "CreatoDisplay-Bold.otf", style: "normal", weight: "700" },
  { family: "IV Creato", file: "CreatoDisplay-ExtraBold.otf", style: "normal", weight: "800" },
  { family: "IV Creato", file: "CreatoDisplay-Black.otf", style: "normal", weight: "900" },
];
if (typeof document !== "undefined") {
  const handle = delayRender("ig-viral fonts");
  Promise.all(
    FONT_FILES.map(async (f) => {
      try {
        const face = new FontFace(f.family, `url(${staticFile(`fonts/ig-viral/${f.file}`)})`, { style: f.style, weight: f.weight });
        await face.load();
        document.fonts.add(face);
      } catch (e) {
        if (!f.optional) throw e;
      }
    }),
  )
    .then(() => continueRender(handle))
    .catch((e) => cancelRender(e));
}
export const SANS = `"IV Creato", ${fallback.fontFamily}, "Helvetica Neue", sans-serif`;
export const SERIF = `"IV Garamond", ${garamondFree.fontFamily}, Georgia, serif`;
export const UI = `-apple-system, "SF Pro Text", ${fallback.fontFamily}, sans-serif`;

/* ---------- Tokens ---------- */
export const C = {
  white: "#FFFFFF",
  dim: "rgba(255,255,255,0.32)",
  ink: "#111827",
  navy: "#0F1B2D",
  blue: "#2F6BFF",
  blueCream: "#3B6FD8",
  button: "#3B82F6",
  mint: "#6EE7B7",
  green: "#22C55E",
  red: "#E5484D",
  cream: "#F4F3EF",
  glass: "rgba(26,29,36,0.86)",
  diamondA: "#1E88E5",
  diamondB: "#4FC3F7",
};
export const FPS = 30;
export const f = (s: number) => Math.round(s * FPS);
export const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
export const outCubic = Easing.bezier(0.33, 1, 0.68, 1);
export const inOut = Easing.inOut(Easing.cubic);
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const SHADOW = "0 2px 18px rgba(0,0,0,0.45), 0 1px 3px rgba(0,0,0,0.3)";
export const CARD_SHADOW = "0 24px 60px rgba(0,0,0,0.28), 0 4px 14px rgba(0,0,0,0.12)";

/** 0→1 progress of an in-animation starting at `at`, lasting `len` frames, ease-out expo. */
export const prog = (frame: number, at: number, len = 6, easing = outExpo) => interpolate(frame, [at, at + len], [0, 1], { ...clamp, easing });

/** Pop-in/out style used by every card, icon and panel: fade + blur + slight scale. */
export const popStyle = (frame: number, at: number, out?: number, opts: { len?: number; outLen?: number; from?: number; dy?: number } = {}) => {
  const { len = 6, outLen = 5, from = 0.92, dy = 0 } = opts;
  const p = prog(frame, at, len);
  const q = out === undefined ? 0 : interpolate(frame, [out - outLen, out], [0, 1], clamp);
  return {
    opacity: p * (1 - q),
    filter: `blur(${(1 - p) * 10 + q * 10}px)`,
    transform: `translateY(${(1 - p) * dy}px) scale(${from + (1 - from) * p})`,
  } as React.CSSProperties;
};

/* ---------- Backgrounds ---------- */
/** Blue gradient with soft vertical light rays (the "blue world"). */
export const BlueBg: React.FC<{ drift?: boolean }> = ({ drift = true }) => {
  const frame = useCurrentFrame();
  const x = drift ? Math.sin(frame / 90) * 30 : 0;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #5E9DDD 0%, #3D88D3 30%, #307FCD 55%, #2A70BD 80%, #2163AC 100%)" }}>
      <AbsoluteFill
        style={{
          opacity: 0.55,
          transform: `translateX(${x}px) skewX(-8deg) scale(1.2)`,
          backgroundImage:
            "repeating-linear-gradient(90deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0.10) 60px, rgba(255,255,255,0) 140px, rgba(0,20,60,0.10) 200px, rgba(255,255,255,0) 260px)",
          filter: "blur(18px)",
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(120% 70% at 50% 15%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 55%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(130% 90% at 50% 50%, rgba(0,0,0,0) 55%, rgba(5,25,70,0.35) 100%)" }} />
    </AbsoluteFill>
  );
};

/** Cream paper with a faint grid and a soft vignette (the "cream world"). */
export const CreamBg: React.FC<{ grid?: boolean }> = ({ grid = true }) => (
  <AbsoluteFill style={{ background: C.cream }}>
    {grid && (
      <AbsoluteFill
        style={{
          opacity: 0.5,
          backgroundImage: "linear-gradient(rgba(0,0,0,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.035) 1px, transparent 1px)",
          backgroundSize: "90px 90px",
        }}
      />
    )}
    <AbsoluteFill style={{ background: "radial-gradient(110% 80% at 50% 45%, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0) 50%, rgba(120,110,90,0.12) 100%)" }} />
  </AbsoluteFill>
);

/** Dark-studio stand-in (use real footage in reels). */
export const DarkBg: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(90% 60% at 50% 35%, #12233F 0%, #070B14 55%, #030407 100%)" }} />
);

/* ---------- Karaoke caption ---------- */
export type KWord = { text: string; at: number; s?: "b" | "i" };
/**
 * Two-line karaoke caption. All words of the phrase are laid out at `start` at 32% white and light to
 * 100% on their own `at` (3 f). `br` = index of the first word of line 2. Exits with blur at `end`.
 */
export const Karaoke: React.FC<{
  words: KWord[];
  br?: number;
  start?: number;
  end: number;
  y?: number;
  size?: number;
  color?: string;
  dimColor?: string;
  accent?: string;
  shadow?: boolean;
}> = ({ words, br, start, end, y = 1180, size = 32, color = C.white, dimColor = C.dim, accent, shadow = true }) => {
  const frame = useCurrentFrame();
  const s0 = start ?? words[0].at;
  if (frame < s0 || frame > end) return null;
  const out = interpolate(frame, [end - 4, end], [0, 1], clamp);
  const lines = br === undefined ? [words] : [words.slice(0, br), words.slice(br)];
  return (
    <AbsoluteFill style={{ alignItems: "center", opacity: 1 - out, filter: `blur(${out * 8}px)` }}>
      <div style={{ position: "absolute", top: y, width: 940, textAlign: "center", transform: "translateY(-50%)" }}>
        {lines.map((ln, li) => (
          <div key={li} style={{ lineHeight: 1.08, marginTop: li ? 4 : 0 }}>
            {ln.map((w, wi) => {
              const lit = interpolate(frame, [w.at, w.at + 3], [0, 1], clamp);
              const isI = w.s === "i";
              const isB = w.s === "b";
              const c = isI && accent ? accent : color;
              return (
                <span
                  key={wi}
                  style={{
                    fontFamily: isI ? SERIF : SANS,
                    fontStyle: isI ? "italic" : "normal",
                    fontWeight: isB ? 700 : isI ? 400 : 500,
                    fontSize: isB ? size * 1.5 : isI ? size * 1.6 : size,
                    letterSpacing: isI ? "-0.01em" : "-0.015em",
                    color: interpolateColors(lit, [0, 1], [dimColor, c]),
                    textShadow: shadow ? SHADOW : "none",
                    marginRight: wi < ln.length - 1 ? size * 0.28 : 0,
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Cards ---------- */
/** Floating white UI card that pops in at `at` and blurs out at `out`. Position by `y` (centre) and `width`. */
export const Card: React.FC<{ at: number; out?: number; y: number; width?: number; dark?: boolean; radius?: number; pad?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  at,
  out,
  y,
  width = 700,
  dark,
  radius = 28,
  pad = 28,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  if (frame < at || (out !== undefined && frame > out)) return null;
  return (
    <AbsoluteFill style={{ alignItems: "center", pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: y,
          width,
          padding: pad,
          borderRadius: radius,
          background: dark ? C.glass : C.white,
          border: dark ? "1px solid rgba(255,255,255,0.08)" : "none",
          boxShadow: CARD_SHADOW,
          fontFamily: UI,
          color: dark ? C.white : C.ink,
          translate: "0 -50%",
          ...popStyle(frame, at, out),
          ...style,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

/** Rounded white app-icon tile (e.g. "$", hourglass, Claude logo). Use in a row, staggered on each noun. */
export const IconTile: React.FC<{ at: number; out?: number; size?: number; children: React.ReactNode }> = ({ at, out, size = 104, children }) => {
  const frame = useCurrentFrame();
  if (frame < at || (out !== undefined && frame > out)) return null;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.24,
        background: C.white,
        boxShadow: CARD_SHADOW,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: C.button,
        fontFamily: UI,
        fontWeight: 700,
        fontSize: size * 0.48,
        ...popStyle(frame, at, out),
      }}
    >
      {children}
    </div>
  );
};

/* ---------- Split panel ---------- */
/** Top panel (blue or cream) that slides down from above at `at` and pushes the footage down. */
export const SplitPanel: React.FC<{
  at: number;
  out: number;
  kind?: "blue" | "cream";
  height?: number;
  footage: React.ReactNode;
  children: React.ReactNode;
}> = ({ at, out, kind = "blue", height = 820, footage, children }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 12);
  const q = interpolate(frame, [out - 8, out], [0, 1], { ...clamp, easing: inOut });
  const k = p * (1 - q);
  const blur = interpolate(frame, [at, at + 6, at + 14], [0, 15, 0], clamp) + interpolate(frame, [out - 8, out - 3, out], [0, 15, 0], clamp);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translateY(${k * height * 0.55}px)`, filter: `blur(${blur}px)` }}>{footage}</AbsoluteFill>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height, transform: `translateY(${(k - 1) * height}px)`, overflow: "hidden", filter: `blur(${(1 - Math.min(1, p * 1.4)) * 12}px)` }}>
        {kind === "blue" ? <BlueBg /> : <CreamBg />}
        <AbsoluteFill>{children}</AbsoluteFill>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Full-screen text card helpers ---------- */
/** Centred line mixing sans / bold / italic, for blue or cream cards. */
export const CardLine: React.FC<{ words: { text: string; s?: "b" | "i" }[]; size?: number; color?: string; italicColor?: string; y?: number }> = ({
  words,
  size = 36,
  color = C.white,
  italicColor,
  y = 860,
}) => (
  <AbsoluteFill style={{ alignItems: "center" }}>
    <div style={{ position: "absolute", top: y, width: 960, textAlign: "center", translate: "0 -50%" }}>
      {words.map((w, i) => (
        <span
          key={i}
          style={{
            fontFamily: w.s === "i" ? SERIF : SANS,
            fontStyle: w.s === "i" ? "italic" : "normal",
            fontWeight: w.s === "b" ? 700 : w.s === "i" ? 400 : 500,
            fontSize: w.s === "b" ? size * 1.7 : w.s === "i" ? size * 1.5 : size,
            color: w.s === "i" && italicColor ? italicColor : color,
            letterSpacing: "-0.015em",
            marginRight: size * 0.28,
          }}
        >
          {w.text}
        </span>
      ))}
    </div>
  </AbsoluteFill>
);

/** One word per onset, hard swaps, on a blue card (the "So does / that / … / dead?" device). */
export const WordByWord: React.FC<{ words: KWord[]; size?: number; y?: number; color?: string }> = ({ words, size = 64, y = 860, color = C.white }) => {
  const frame = useCurrentFrame();
  let cur: KWord | undefined;
  for (const w of words) if (frame >= w.at) cur = w;
  if (!cur) return null;
  const isI = cur.s === "i";
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: y,
          translate: "0 -50%",
          fontFamily: isI ? SERIF : SANS,
          fontStyle: isI ? "italic" : "normal",
          fontWeight: isI ? 400 : 500,
          fontSize: isI ? size * 1.35 : size,
          color,
          letterSpacing: "-0.015em",
        }}
      >
        {cur.text}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Hand-drawn strokes ---------- */
/** Imperfect red ellipse drawn around a box (cx, cy, w, h in px), starting at `at`. */
export const RedCircle: React.FC<{ at: number; cx: number; cy: number; w: number; h: number; len?: number; color?: string; stroke?: number }> = ({
  at,
  cx,
  cy,
  w,
  h,
  len = 11,
  color = C.red,
  stroke = 3.5,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + len], [0, 1], { ...clamp, easing: inOut });
  if (p <= 0) return null;
  const rx = w / 2 + 18;
  const ry = h / 2 + 10;
  // slightly open, overshooting loop like a marker
  const d = `M ${cx - rx * 0.2} ${cy - ry * 1.02} C ${cx + rx * 0.9} ${cy - ry * 1.15}, ${cx + rx * 1.12} ${cy + ry * 0.9}, ${cx + rx * 0.1} ${cy + ry} C ${cx - rx * 1.05} ${cy + ry * 1.05}, ${cx - rx * 1.1} ${cy - ry * 0.75}, ${cx + rx * 0.15} ${cy - ry * 1.08}`;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}>
        <path d={d} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
      </svg>
    </AbsoluteFill>
  );
};

/** Red strike line across a box, drawn L→R over 5 f. */
export const Strike: React.FC<{ at: number; x: number; y: number; w: number; color?: string }> = ({ at, x, y, w, color = C.red }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 5, outCubic);
  if (p <= 0) return null;
  return <div style={{ position: "absolute", left: x, top: y, width: w * p, height: 4, borderRadius: 2, background: color, transform: "rotate(-4deg)", transformOrigin: "left center" }} />;
};

/* ---------- Numbers ---------- */
const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
/** Count-up that fades in from blur, eases out, then turns mint green with a glow and a particle burst. */
export const Counter: React.FC<{
  at: number;
  from: number;
  to: number;
  dur?: number;
  y?: number;
  size?: number;
  format?: (n: number) => string;
  green?: boolean;
  color?: string;
}> = ({ at, from, to, dur = 54, y = 1000, size = 96, format = money, green = true, color = C.white }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const t = interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const v = from + (to - from) * t;
  const inP = prog(frame, at, 6);
  const done = frame >= at + dur;
  const g = green ? interpolate(frame, [at + dur, at + dur + 4], [0, 1], clamp) : 0;
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: y,
          translate: "0 -50%",
          fontFamily: SANS,
          fontWeight: 700,
          fontSize: size,
          letterSpacing: "-0.03em",
          color: g > 0.5 ? "#E9FFF4" : color,
          opacity: inP,
          filter: `blur(${(1 - inP) * 14}px)`,
          textShadow: g > 0 ? `0 0 ${18 * g}px ${C.green}, 0 0 ${42 * g}px rgba(34,197,94,0.55)` : SHADOW,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {format(done ? to : v)}
      </div>
      {green && done && <Particles at={at + dur} x={540} y={y} />}
    </AbsoluteFill>
  );
};

/** Small green particle burst (money arriving). */
export const Particles: React.FC<{ at: number; x: number; y: number; n?: number; color?: string; len?: number }> = ({ at, x, y, n = 16, color = C.green, len = 14 }) => {
  const frame = useCurrentFrame();
  const t = (frame - at) / len;
  if (t < 0 || t > 1) return null;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const a = random(`a${i}${at}`) * Math.PI - Math.PI; // upward half
        const d = 60 + random(`d${i}${at}`) * 170;
        const e = Easing.out(Easing.quad)(t);
        const s = 6 + random(`s${i}${at}`) * 10;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + Math.cos(a) * d * e * 1.6,
              top: y + Math.sin(a) * d * e,
              width: s,
              height: s * 0.7,
              borderRadius: 2,
              background: color,
              opacity: 1 - t,
              transform: `rotate(${random(`r${i}`) * 180}deg)`,
              boxShadow: `0 0 8px ${color}`,
            }}
          />
        );
      })}
    </>
  );
};

/** Countdown circle (e.g. 60 → 0) that runs from `at` for `seconds`. Default bottom-left. */
export const Countdown: React.FC<{ at: number; seconds: number; x?: number; y?: number; size?: number }> = ({ at, seconds, x = 60, y = 1720, size = 60 }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const el = (frame - at) / FPS;
  const left = Math.max(0, Math.ceil(seconds - el));
  const p = Math.min(1, el / seconds);
  const r = size / 2 - 3;
  const circ = 2 * Math.PI * r;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: size, height: size, ...popStyle(frame, at) }}>
      <svg width={size} height={size} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="rgba(0,0,0,0.35)" stroke="rgba(255,255,255,0.25)" strokeWidth={3} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.white} strokeWidth={3} strokeDasharray={circ} strokeDashoffset={circ * p} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 700, fontSize: size * 0.36, color: C.white }}>
        {left}
      </div>
    </div>
  );
};

/** Progress ring with a % that counts up through `steps` (e.g. [12, 92, 95]), one step per entry of `ats`. */
export const ProgressRing: React.FC<{ ats: number[]; steps: number[]; x?: number; y?: number; size?: number }> = ({ ats, steps, x = 540, y = 1180, size = 170 }) => {
  const frame = useCurrentFrame();
  if (frame < ats[0]) return null;
  let v = 0;
  for (let i = 0; i < steps.length; i++) {
    const prev = i ? steps[i - 1] : 0;
    v = frame >= ats[i] ? prev + (steps[i] - prev) * prog(frame, ats[i], 15, outCubic) : v;
  }
  const r = size / 2 - 8;
  const circ = 2 * Math.PI * r;
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, ...popStyle(frame, ats[0]) }}>
      <svg width={size} height={size} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="rgba(10,14,24,0.55)" stroke="rgba(255,255,255,0.12)" strokeWidth={10} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.button} strokeWidth={10} strokeDasharray={circ} strokeDashoffset={circ * (1 - v / 100)} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 700, fontSize: size * 0.26, color: C.white }}>
        {Math.round(v)}%
      </div>
    </div>
  );
};

/* ---------- Chapter marker ---------- */
/** Blue diamond with numeral + caps eyebrow + bold title (+ optional subtitle), left of centre. */
export const Diamond: React.FC<{ at: number; out?: number; n: number | string; eyebrow?: string; title: string; sub?: string; x?: number; y?: number; ghost?: string }> = ({
  at,
  out,
  n,
  eyebrow,
  title,
  sub,
  x = 70,
  y = 1180,
  ghost,
}) => {
  const frame = useCurrentFrame();
  if (frame < at || (out !== undefined && frame > out)) return null;
  const titleP = prog(frame, at + 2, 4);
  const subP = prog(frame, at + 8, 5);
  return (
    <AbsoluteFill>
      {ghost && (
        <div style={{ position: "absolute", top: y - 70, width: 1080, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 150, color: "rgba(255,255,255,0.09)", filter: "blur(9px)", letterSpacing: "-0.03em", ...popStyle(frame, at, out, { len: 8 }) }}>
          {ghost}
        </div>
      )}
      <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 22, translate: "0 -50%" }}>
        <div style={{ width: 54, height: 54, display: "flex", alignItems: "center", justifyContent: "center", ...popStyle(frame, at, out, { len: 4 }) }}>
          <div style={{ position: "absolute", width: 40, height: 40, transform: "rotate(45deg)", borderRadius: 6, background: `linear-gradient(135deg, ${C.diamondB}, ${C.diamondA})`, boxShadow: "0 0 18px rgba(79,195,247,0.55)" }} />
          <span style={{ position: "relative", fontFamily: SANS, fontWeight: 700, fontSize: 20, color: C.white }}>{n}</span>
        </div>
        <div style={{ opacity: titleP, filter: `blur(${(1 - titleP) * 6}px)` }}>
          {eyebrow && <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 13, letterSpacing: "0.12em", color: "rgba(255,255,255,0.7)", textTransform: "uppercase" }}>{eyebrow}</div>}
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 36, color: C.white, letterSpacing: "-0.015em", textShadow: SHADOW }}>{title}</div>
          {sub && <div style={{ fontFamily: SANS, fontWeight: 400, fontSize: 18, color: "rgba(255,255,255,0.8)", opacity: subP }}>{sub}</div>}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- CTA ---------- */
/** IG-style comment bar where `text` types in from `typeAt` (~12 chars/s) and is sent. */
export const CommentBar: React.FC<{ at: number; typeAt: number; text: string; y?: number; cps?: number }> = ({ at, typeAt, text, y = 1300, cps = 12 }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const n = Math.max(0, Math.min(text.length, Math.floor(((frame - typeAt) / FPS) * cps)));
  const typed = frame >= typeAt ? text.slice(0, n) : "";
  const doneAt = typeAt + Math.ceil((text.length / cps) * FPS);
  const press = interpolate(frame, [doneAt + 4, doneAt + 6, doneAt + 10], [1, 0.9, 1], clamp);
  const caret = Math.floor(frame / 15) % 2 === 0;
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: y,
          width: 760,
          height: 84,
          borderRadius: 42,
          background: "rgba(28,31,38,0.92)",
          border: "1px solid rgba(255,255,255,0.10)",
          display: "flex",
          alignItems: "center",
          padding: "0 14px",
          gap: 16,
          translate: "0 -50%",
          boxShadow: CARD_SHADOW,
          ...popStyle(frame, at),
        }}
      >
        <div style={{ width: 54, height: 54, borderRadius: 27, background: "linear-gradient(135deg,#4FC3F7,#1E88E5)" }} />
        <div style={{ flex: 1, fontFamily: UI, fontSize: 28, color: typed ? C.white : "rgba(255,255,255,0.45)" }}>
          {typed || "Add a comment…"}
          {frame >= typeAt && n < text.length && caret ? <span style={{ color: C.button }}>|</span> : null}
        </div>
        <div style={{ width: 56, height: 56, borderRadius: 28, background: C.button, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${press})` }}>
          <svg width={26} height={26} viewBox="0 0 24 24">
            <path d="M12 19V5M5 12l7-7 7 7" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Transitions ---------- */
/** Blur amount for the house blur cut: blur-out over the last `outLen` frames before `cut`, sharpen over `inLen` after. */
export const blurCut = (frame: number, cut: number, outLen = 4, inLen = 9, max = 22) =>
  interpolate(frame, [cut - outLen, cut], [0, max], clamp) * (frame < cut ? 1 : 0) + (frame >= cut ? interpolate(frame, [cut, cut + inLen], [max, 0], { ...clamp, easing: outExpo }) : 0);

/** Rounded phone frame; put footage or a screen recording inside. */
export const Phone: React.FC<{ x: number; y: number; w: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, w, children, style }) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y - (w * 2.05) / 2, width: w, height: w * 2.05, borderRadius: w * 0.13, overflow: "hidden", background: "#000", boxShadow: "0 30px 80px rgba(0,0,0,0.45), 0 0 0 6px #111, 0 0 0 7px rgba(255,255,255,0.12)", ...style }}>
    {children}
  </div>
);
