// APPLE LOOK VIRAL building blocks (see .claude/skills/apple-look-viral/SKILL.md).
// Look de keynote de Apple para anuncios de producto: texto chico centrado con una palabra en acento,
// fondos que respiran, vidrio 3D, iPhone flotando, pills de UI, números grandes, cursor y logo final.
// Fuentes: Poppins (reels fintech) y SF Pro Display si está instalada en la Mac; si no, Inter (sustituto libre).
import React from "react";
import { AbsoluteFill, Easing, interpolate, interpolateColors, random, useCurrentFrame } from "remotion";
import { loadFont as loadPoppins } from "@remotion/google-fonts/Poppins";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";

const poppins = loadPoppins("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin", "latin-ext"] });
const inter = loadInter("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin", "latin-ext"] });

/* ---------- Fuentes ---------- */
/** Reels fintech / SaaS (GatesFX): geométrica redonda. */
export const POPPINS = `${poppins.fontFamily}, "Helvetica Neue", sans-serif`;
/** Reels Apple / apps: SF Pro Display si está instalada localmente, Inter como sustituto. */
export const APPLE = `"SF Pro Display", "SF Pro Text", ${inter.fontFamily}, "Helvetica Neue", sans-serif`;
/** UI dentro del teléfono y de las tarjetas. */
export const UI = `"SF Pro Text", ${inter.fontFamily}, sans-serif`;

/* ---------- Tokens ---------- */
export const C = {
  ink: "#000409",
  appleInk: "#030305",
  appleGrey: "#A1A1A6",
  white: "#FFFFFF",
  accent: "#1454E7", // azul dominante del set (palabra clave)
  accentDark: "#3454ED", // palabra clave sobre navy
  negation: "#CF001C", // solo para 'isn't' / 'no'
  etherTop: "#EDF4FE",
  etherBottom: "#C1D5FC",
  etherBlob: "#234FCC",
  navy: "#0B111C",
  night: "#06101D",
  cyan: "#498EBD",
  appleBg: "#F5F5F7",
  glassBlue: "#4F76C9",
  pillOn: "#1454E7",
  pillOff: "#729CFA",
  glassCyan: "#4AB9EF",
  mint: "#34DB91",
  green: "#4ADE80",
  orange: "#F47E30",
  line: "#E5E7EB",
  label: "#6B7280",
};
export const FPS = 30;
export const f = (s: number) => Math.round(s * FPS);
export const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
export const outCubic = Easing.bezier(0.33, 1, 0.68, 1);
export const inOut = Easing.inOut(Easing.cubic);
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Progreso 0→1 de una entrada que empieza en `at` y dura `len` frames (ease-out fuerte). */
export const prog = (frame: number, at: number, len = 6, easing = outExpo) =>
  interpolate(frame, [at, at + len], [0, 1], { ...clamp, easing });

/** Entrada/salida de la casa: blur + desplazamiento corto, nunca scale pop. */
export const focusIn = (frame: number, at: number, out?: number, o: { len?: number; outLen?: number; dy?: number; dx?: number; blur?: number } = {}) => {
  const { len = 8, outLen = 6, dy = 40, dx = 0, blur = 24 } = o;
  const p = prog(frame, at, len);
  const q = out === undefined ? 0 : interpolate(frame, [out - outLen, out], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return {
    opacity: p * (1 - q),
    filter: `blur(${(1 - p) * blur + q * blur}px)`,
    transform: `translate(${(1 - p) * dx}px, ${(1 - p) * dy}px)`,
  } as React.CSSProperties;
};

/* ---------- Fondos (los cuatro mundos) ---------- */
/** 1. Degradado blanco-azulado etéreo con una mancha azul que respira en una esquina (GatesFX). */
export const EtherealBg: React.FC<{ corner?: "br" | "bl" | "tr" | "tl" }> = ({ corner = "br" }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const pos = { br: [80, 82], bl: [20, 82], tr: [80, 18], tl: [20, 18] }[corner];
  const x = pos[0] + Math.sin(t * 0.6) * 8;
  const y = pos[1] + Math.cos(t * 0.45) * 6;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.etherTop} 0%, #E3ECFD 45%, ${C.etherBottom} 100%)` }}>
      <AbsoluteFill style={{ background: `radial-gradient(55% 35% at ${x}% ${y}%, rgba(35,79,204,0.42) 0%, rgba(87,115,188,0.18) 45%, rgba(255,255,255,0) 75%)`, filter: "blur(40px)" }} />
      <AbsoluteFill style={{ background: `radial-gradient(60% 40% at ${100 - x}% ${100 - y}%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 70%)` }} />
    </AbsoluteFill>
  );
};

/** 2. Azul noche con curvas de luz (navy) o con dos arcos de eclipse cian (eclipse). */
export const NightBg: React.FC<{ variant?: "curves" | "eclipse" }> = ({ variant = "curves" }) => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 70) * 20;
  if (variant === "eclipse") {
    return (
      <AbsoluteFill style={{ background: "#000000" }}>
        {[-1, 1].map((s) => (
          <div key={s} style={{ position: "absolute", left: 540 - 700, top: s < 0 ? -1180 + drift : 1500 - drift, width: 1400, height: 1400, borderRadius: "50%", boxShadow: `0 0 0 3px rgba(254,255,255,0.9), 0 0 60px 18px ${C.cyan}, inset 0 0 80px 10px rgba(73,142,189,0.5)` }} />
        ))}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: `radial-gradient(90% 60% at 50% 40%, #0E1A2E 0%, ${C.night} 60%, #02060E 100%)` }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, filter: "blur(2px)" }}>
        <defs>
          <linearGradient id="alvCurve" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#163D74" stopOpacity="0" />
            <stop offset="0.6" stopColor="#2F6BFF" stopOpacity="0.9" />
            <stop offset="1" stopColor="#7FB8FF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`M ${-100 + drift} 1900 C 300 1400, 500 700, ${1200 - drift} -100`} stroke="url(#alvCurve)" strokeWidth={6} fill="none" />
        <path d={`M ${-200 + drift} 1700 C 260 1300, 620 600, ${1150 - drift} 200`} stroke="url(#alvCurve)" strokeWidth={2} fill="none" opacity={0.6} />
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(40% 25% at 70% 30%, rgba(47,107,255,0.25) 0%, rgba(0,0,0,0) 70%)" }} />
    </AbsoluteFill>
  );
};

/** 3. Mundo Apple: gris #F5F5F7, blanco o negro puros. */
export const AppleBg: React.FC<{ tone?: "grey" | "white" | "black" }> = ({ tone = "grey" }) => (
  <AbsoluteFill style={{ background: tone === "grey" ? C.appleBg : tone === "white" ? "#FFFFFF" : "#000000" }} />
);

/** 4. Color de marca plano (solo para la marca y el cierre). */
export const BrandBg: React.FC<{ color: string }> = ({ color }) => <AbsoluteFill style={{ background: color }} />;

/* ---------- Texto ---------- */
export type W = { text: string; at: number; k?: "key" | "neg" | "big" };

/**
 * Frase chica centrada (cat. 01). Cada palabra cae desde ~60 px arriba con blur y se asienta en 4–5 f,
 * escalonadas por su `at` (≈3 f entre palabras en el gancho). Sale con `exit`:
 *  - "shrink": la frase se encoge hasta ~30% y se desvanece (r01 31.0 s),
 *  - "smear": barrido horizontal con motion blur (r02 6.8 s),
 *  - "blur": blur y fade (por defecto).
 */
export const Phrase: React.FC<{
  words: W[];
  end?: number;
  y?: number;
  size?: number;
  font?: string;
  color?: string;
  keyColor?: string;
  weight?: number;
  exit?: "blur" | "shrink" | "smear";
  settle?: boolean; // la frase entra un poco más grande e inclinada y se asienta (r01 'More power')
  maxWidth?: number;
}> = ({ words, end, y = 960, size = 42, font = POPPINS, color = C.ink, keyColor = C.accent, weight = 600, exit = "blur", settle = false, maxWidth = 900 }) => {
  const frame = useCurrentFrame();
  const start = words[0]?.at ?? 0;
  const outLen = exit === "shrink" ? 12 : 5;
  const q = end === undefined ? 0 : interpolate(frame, [end - outLen, end], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const s = settle ? interpolate(frame, [start, start + 7], [1.28, 1], { ...clamp, easing: outExpo }) : 1;
  const rot = settle ? interpolate(frame, [start, start + 7], [-3, 0], { ...clamp, easing: outExpo }) : 0;
  let exitStyle: React.CSSProperties = {};
  if (exit === "shrink") exitStyle = { transform: `scale(${1 - 0.7 * q})`, opacity: 1 - interpolate(q, [0.7, 1], [0, 1], clamp) };
  const smearId = `alvSmear${start}`;
  if (exit === "smear") exitStyle = { transform: `translateX(${q * 120}px)`, filter: `url(#${smearId}) blur(${q * 3}px)`, opacity: 1 - q };
  if (exit === "blur") exitStyle = { filter: `blur(${q * 16}px)`, opacity: 1 - q };
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      {exit === "smear" && <MotionSmearDefs amount={q * 40} id={smearId} />}
      <div style={{ position: "absolute", top: y, transform: `translateY(-50%) scale(${s}) rotate(${rot}deg)`, width: maxWidth, display: "flex", justifyContent: "center" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", columnGap: size * 0.26, ...exitStyle }}>
          {words.map((w, i) => {
            const p = prog(frame, w.at, 5);
            const c = w.k === "neg" ? C.negation : w.k === "key" || w.k === "big" ? keyColor : color;
            const fs = w.k === "big" ? size * 2 : size;
            return (
              <span
                key={i}
                style={{
                  fontFamily: font,
                  fontWeight: w.k === "big" ? Math.min(weight + 100, 700) : weight,
                  fontSize: fs,
                  letterSpacing: "-0.01em",
                  color: c,
                  opacity: p,
                  filter: `blur(${(1 - p) * 10}px)`,
                  transform: `translateY(${(1 - p) * -60}px)`,
                  display: "inline-block",
                  lineHeight: 1.15,
                  whiteSpace: "pre",
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Filtro SVG de motion blur horizontal (para salidas 'smear' y transiciones). */
export const MotionSmearDefs: React.FC<{ amount: number; id?: string }> = ({ amount, id = "alvSmear" }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation={`${Math.max(0, amount)} 0`} />
    </filter>
  </svg>
);

/**
 * Jerarquía chica-grande (r03 'They give you / The funds / you focus on / trading', r01 'upgrade / the way you trade').
 * Cada línea entra con focusIn escalonado.
 */
export const HeroStack: React.FC<{ lines: { text: string; at: number; big?: boolean; key?: boolean }[]; end?: number; y?: number; size?: number; font?: string; color?: string; keyColor?: string }> = ({
  lines, end, y = 960, size = 40, font = POPPINS, color = C.ink, keyColor = C.accent,
}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: y, transform: "translateY(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: size * 0.2 }}>
        {lines.map((l, i) => (
          <div key={i} style={{ fontFamily: font, fontWeight: l.big ? 700 : 600, fontSize: l.big ? size * 2.4 : size, letterSpacing: l.big ? "-0.03em" : "-0.01em", lineHeight: 1, color: l.key || l.big ? keyColor : color, ...focusIn(frame, l.at, end, { dy: 30, len: 7 }) }}>
            {l.text}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Tarjeta de feature estilo Apple (cat. 03, r05 'Find photos.'): ícono degradado arriba-izquierda + 2–3 líneas grandes
 * alineadas a la izquierda al 9% del borde. Cada línea entra gris y se oscurece; el ícono llega ~6 f después del texto.
 */
export const AppleFeature: React.FC<{ lines: string[]; at: number; end?: number; icon?: React.ReactNode; dark?: boolean; size?: number; y?: number; gap?: number }> = ({
  lines, at, end, icon, dark = false, size = 100, y = 900, gap = 4,
}) => {
  const frame = useCurrentFrame();
  const ink = dark ? C.white : C.appleInk;
  const q = end === undefined ? 0 : interpolate(frame, [end - 5, end], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: 1 - q, filter: `blur(${q * 12}px)` }}>
      <div style={{ position: "absolute", left: 100, top: y, transform: "translateY(-50%)" }}>
        {icon && <div style={{ marginBottom: 26, height: 80, ...focusIn(frame, at + 6, undefined, { dy: 0, len: 6, blur: 6 }) }}>{icon}</div>}
        {lines.map((l, i) => {
          const a = at + i * gap;
          const p = prog(frame, a, 4, Easing.linear);
          const dark2 = prog(frame, a + 3, 8);
          return (
            <div key={i} style={{ fontFamily: APPLE, fontWeight: 500, fontSize: size, lineHeight: 1.02, letterSpacing: "-0.02em", color: interpolateColors(dark2, [0, 1], [C.appleGrey, ink]), opacity: p, transform: `translateY(${(1 - p) * 10}px)` }}>
              {l}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Ícono de línea con degradado naranja-rojo estilo Apple (lupa, mano, candado: pasa un path SVG 24×24). */
export const GradientIcon: React.FC<{ d: string; size?: number; from?: string; to?: string }> = ({ d, size = 80, from = "#E38528", to = "#E5484D" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <defs>
      <linearGradient id={`gi${from}${to}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={from} />
        <stop offset="1" stopColor={to} />
      </linearGradient>
    </defs>
    <path d={d} fill="none" stroke={`url(#gi${from}${to})`} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const ICON = {
  search: "M10.5 4a6.5 6.5 0 1 1 0 13a6.5 6.5 0 0 1 0-13z M15.3 15.3 L20 20",
  lock: "M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
  hand: "M8 13V6.5a1.5 1.5 0 0 1 3 0V12 M11 11V5a1.5 1.5 0 0 1 3 0v6 M14 11V6.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-2.5-3.5a1.5 1.5 0 0 1 2.4-1.8L8 14",
};

/** Subrayado de garabato azul que se dibuja bajo la palabra clave (~0.3 s, después de que la palabra ya está). */
export const Scribble: React.FC<{ at: number; x: number; y: number; w: number; color?: string; len?: number }> = ({ at, x, y, w, color = C.accent, len = 9 }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, len, inOut);
  const d = `M 0 6 L ${w} 2 L ${w * 0.12} 16 L ${w * 0.62} 22`;
  const L = w * 2.6;
  return (
    <svg width={w + 10} height={30} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
      <path d={d} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={L} strokeDashoffset={L * (1 - p)} />
    </svg>
  );
};

/* ---------- Vidrio ---------- */
const glassFill = (tint = "79,118,201") =>
  `linear-gradient(145deg, rgba(255,255,255,0.75) 0%, rgba(${tint},0.55) 38%, rgba(${tint},0.85) 70%, rgba(255,255,255,0.55) 100%)`;
export const GLASS_BORDER = "inset 0 0 0 2px rgba(255,255,255,0.75), inset 0 8px 24px rgba(255,255,255,0.55), inset 0 -10px 30px rgba(20,40,120,0.35)";

/**
 * Objeto 3D de vidrio (cat. 06): logo, '+', moneda, tile. Gira lento en Y y flota.
 * `children` es el glifo blanco del objeto (letra, '+', '$').
 */
export const GlassObject: React.FC<{ at: number; out?: number; x?: number; y?: number; size?: number; shape?: "tile" | "coin" | "orb"; tint?: string; spin?: number; children?: React.ReactNode }> = ({
  at, out, x = 540, y = 900, size = 380, shape = "tile", tint = "79,118,201", spin = 20, children,
}) => {
  const frame = useCurrentFrame();
  const t = (frame - at) / FPS;
  const radius = shape === "tile" ? size * 0.26 : "50%";
  const assemble = prog(frame, at, 20);
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, perspective: 1400, ...focusIn(frame, at, out, { dy: 50, len: 14, blur: 30 }) }}>
      <div
        style={{
          width: "100%", height: "100%", borderRadius: radius,
          background: shape === "orb" ? `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.95) 0%, rgba(${tint},0.7) 35%, rgba(10,25,80,0.95) 100%)` : glassFill(tint),
          boxShadow: `${GLASS_BORDER}, 0 40px 90px rgba(35,79,204,0.35), 0 0 80px rgba(80,140,255,0.35)`,
          transform: `rotateY(${Math.sin(t * 0.8) * spin}deg) rotateX(${8 + Math.sin(t * 0.6) * 4}deg) translateY(${Math.sin(t * 1.3) * 10}px) scale(${0.9 + 0.1 * assemble})`,
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "white", fontFamily: POPPINS, fontWeight: 700, fontSize: size * 0.48,
          textShadow: "0 4px 20px rgba(20,60,200,0.6)",
        }}
      >
        {children}
      </div>
    </div>
  );
};

/** Pill de UI (cat. 07): activa saturada, inactiva clara, 'glass' cian, o con borde de selección punteado (Figma). */
export const Pill: React.FC<{ text: string; at: number; out?: number; kind?: "on" | "off" | "glass" | "white" | "dark"; selected?: number; size?: number; style?: React.CSSProperties }> = ({
  text, at, out, kind = "on", selected, size = 36, style,
}) => {
  const frame = useCurrentFrame();
  const bg = { on: C.pillOn, off: C.pillOff, glass: `linear-gradient(120deg, rgba(74,185,239,0.25), rgba(74,185,239,0.85))`, white: "#FFFFFF", dark: "rgba(46,46,51,0.92)" }[kind];
  const fg = kind === "white" ? C.ink : C.white;
  const sel = selected === undefined ? 0 : prog(frame, selected, 5);
  return (
    <div style={{ position: "relative", display: "inline-flex", ...focusIn(frame, at, out, { dy: 0, dx: -40, len: 9, blur: 18 }), ...style }}>
      <div style={{ padding: `${size * 0.42}px ${size * 0.95}px`, borderRadius: 999, background: bg, color: fg, fontFamily: POPPINS, fontWeight: 600, fontSize: size, lineHeight: 1, whiteSpace: "nowrap", boxShadow: kind === "glass" || kind === "dark" ? "inset 0 0 0 1.5px rgba(255,255,255,0.35), 0 20px 40px rgba(0,0,0,0.25)" : "0 14px 34px rgba(20,84,231,0.18)" }}>
        {text}
      </div>
      {selected !== undefined && (
        <div style={{ position: "absolute", inset: -12, borderRadius: 999, border: `2px dashed ${C.accent}`, opacity: sel, transform: `scale(${1.04 - 0.04 * sel})` }} />
      )}
    </div>
  );
};

/** Fila de ratios (r01 5.5 s): la activa saturada y más grande, las demás claras. */
export const PillRow: React.FC<{ items: string[]; active: number; at: number; out?: number; y?: number; stagger?: number }> = ({ items, active, at, out, y = 960, stagger = 3 }) => (
  <AbsoluteFill style={{ alignItems: "center" }}>
    <div style={{ position: "absolute", top: y, transform: "translateY(-50%)", display: "flex", gap: 18, alignItems: "center" }}>
      {items.map((t, i) => (
        <Pill key={i} text={t} at={at + i * stagger} out={out} kind={i === active ? "on" : "off"} size={i === active ? 40 : 28} />
      ))}
    </div>
  </AbsoluteFill>
);

/** Pila de pills de vidrio con profundidad (r02 9–11.5 s): las de atrás con blur fuerte, la última al frente. */
export const PillStack: React.FC<{ items: string[]; at: number; out?: number; y?: number; stagger?: number }> = ({ items, at, out, y = 960, stagger = 10 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      {items.map((t, i) => {
        const depth = items.length - 1 - i; // 0 = frente
        const lit = frame >= at + (items.length - 1) * stagger;
        const blur = lit ? depth * 7 : 0;
        return (
          <div key={i} style={{ position: "absolute", left: 140 + i * 90, top: y - depth * 150, filter: `blur(${blur}px)`, opacity: lit ? 1 - depth * 0.2 : 1, transform: `scale(${1 - depth * 0.08})` }}>
            <Pill text={t} at={at + i * stagger} out={out} kind="glass" size={44} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Chips pastel apilados (r01 25 s: lista rápida de extras). */
export const ChipStack: React.FC<{ items: { text: string; tone: "blue" | "red" | "green" }[]; at: number; out?: number; y?: number; stagger?: number }> = ({ items, at, out, y = 860, stagger = 5 }) => {
  const frame = useCurrentFrame();
  const tones = { blue: ["rgba(20,84,231,0.14)", C.accent], red: ["rgba(207,0,28,0.12)", C.negation], green: ["rgba(52,219,145,0.18)", "#0E8A55"] } as const;
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: y, display: "flex", flexDirection: "column", alignItems: "center", gap: 28 }}>
        {items.map((it, i) => (
          <div key={i} style={{ padding: "18px 34px", borderRadius: 999, background: tones[it.tone][0], color: tones[it.tone][1], fontFamily: POPPINS, fontWeight: 600, fontSize: 34, ...focusIn(frame, at + i * stagger, out, { dy: 40, len: 8 }) }}>
            {it.text}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Tarjeta de vidrio (cat. 09/10): clara u oscura, radio ~30, borde blanco al 30%. */
export const GlassCard: React.FC<{ at: number; out?: number; x?: number; y: number; w?: number; h?: number; dark?: boolean; children?: React.ReactNode; style?: React.CSSProperties }> = ({
  at, out, x = 540, y, w = 620, h, dark = true, children, style,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute", left: x - w / 2, top: y, width: w, height: h, padding: 40, borderRadius: 32,
        background: dark ? "linear-gradient(160deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04))" : "rgba(255,255,255,0.72)",
        boxShadow: dark ? "inset 0 0 0 1.5px rgba(255,255,255,0.3), 0 30px 80px rgba(0,0,0,0.45)" : `inset 0 0 0 1.5px rgba(255,255,255,0.9), 0 30px 70px rgba(35,79,204,0.18)`,
        backdropFilter: "blur(20px)",
        ...focusIn(frame, at, out, { dy: 50, len: 10 }),
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/* ---------- Números ---------- */
/**
 * Contador (cat. 09). Sube con ease-out y frena en la cifra dicha (r01: 81%→100% en ~7 f, ~3 puntos por frame).
 * `echo`: al llegar aparece un duplicado más grande y desenfocado que converge al número en ~14 f (r01 9.5 s).
 */
export const Counter: React.FC<{ at: number; from: number; to: number; dur?: number; prefix?: string; suffix?: string; y?: number; size?: number; color?: string; echo?: boolean; label?: string; font?: string; decimals?: number }> = ({
  at, from, to, dur = 8, prefix = "", suffix = "", y = 960, size = 160, color = C.accent, echo = false, label, font = POPPINS, decimals = 0,
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, dur, outCubic);
  const v = from + (to - from) * p;
  const txt = `${prefix}${v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
  const e = echo ? prog(frame, at + dur, 14, outCubic) : 1;
  const base: React.CSSProperties = { fontFamily: font, fontWeight: 700, fontSize: size, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums", lineHeight: 1 };
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: y, transform: "translateY(-50%)", textAlign: "center", ...focusIn(frame, at, undefined, { dy: 0, len: 6, blur: 20 }) }}>
        {label && <div style={{ fontFamily: font, fontWeight: 600, fontSize: size * 0.24, color, marginBottom: 6, opacity: prog(frame, at + dur, 6) }}>{label}</div>}
        <div style={{ position: "relative" }}>
          {echo && frame >= at + dur && e < 1 && (
            <div style={{ ...base, position: "absolute", inset: 0, color, opacity: 0.4 * (1 - e), filter: `blur(${(1 - e) * 8}px)`, transform: `translate(${(1 - e) * 40}px, ${(1 - e) * 16}px) scale(${1 + (1 - e) * 0.25})` }}>{txt}</div>
          )}
          <div style={{ ...base, color, textShadow: "0 0 40px rgba(20,84,231,0.35)" }}>{txt}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Anillo de progreso dentro de tarjeta (r03 20 s '74%', r19 '82%'). */
export const ProgressRing: React.FC<{ at: number; to: number; dur?: number; x?: number; y?: number; size?: number; color?: string; track?: string; textColor?: string }> = ({
  at, to, dur = 30, x = 540, y = 900, size = 260, color = C.accentDark, track = "rgba(255,255,255,0.12)", textColor = C.white,
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, dur, outCubic);
  const r = size / 2 - 14;
  const L = 2 * Math.PI * r;
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, ...focusIn(frame, at, undefined, { dy: 20 }) }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={16} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={16} fill="none" strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - (p * to) / 100)} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: POPPINS, fontWeight: 700, fontSize: size * 0.26, color: textColor }}>{Math.round(p * to)}%</div>
    </div>
  );
};

/* ---------- Teléfono y UI ---------- */
/**
 * iPhone 3D flotando (cat. 08): marco negro, isla, sombra grande; rota lento en perspectiva.
 * `children` es la pantalla (UI real o construida). `zoom` acerca la cámara a un punto de la pantalla (0–1).
 */
export const Phone: React.FC<{ at: number; out?: number; x?: number; y?: number; w?: number; tilt?: number; zoom?: { at: number; scale: number; ox: number; oy: number }; children?: React.ReactNode }> = ({
  at, out, x = 540, y = 980, w = 640, tilt = 14, zoom, children,
}) => {
  const frame = useCurrentFrame();
  const t = (frame - at) / FPS;
  const h = w * 2.08;
  const z = zoom ? prog(frame, zoom.at, 18, inOut) : 0;
  const s = 1 + (zoom ? (zoom.scale - 1) * z : 0);
  return (
    <AbsoluteFill style={{ transform: `scale(${s})`, transformOrigin: zoom ? `${zoom.ox * 100}% ${zoom.oy * 100}%` : "50% 50%" }}>
      <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, perspective: 2200, ...focusIn(frame, at, out, { dy: 120, len: 16, blur: 30 }) }}>
        <div
          style={{
            width: "100%", height: "100%", borderRadius: w * 0.16, background: "#0A0A0C", padding: w * 0.035,
            boxShadow: "inset 0 0 0 3px #3A3A3E, 0 60px 120px rgba(0,0,0,0.35), 0 20px 40px rgba(0,0,0,0.2)",
            transform: `rotateY(${-tilt + Math.sin(t * 0.7) * 4}deg) rotateX(${4 + Math.sin(t * 0.5) * 2}deg) translateY(${Math.sin(t * 1.1) * 8}px)`,
          }}
        >
          <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: w * 0.13, overflow: "hidden", background: "#FFFFFF" }}>
            {children}
            <div style={{ position: "absolute", top: w * 0.03, left: "50%", width: w * 0.3, height: w * 0.085, marginLeft: -w * 0.15, borderRadius: 999, background: "#000" }} />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Cursor de macOS (flecha o mano) que viaja con curva y hace clic en `clickAt`. */
export const Cursor: React.FC<{ path: { at: number; x: number; y: number }[]; clickAt?: number; hand?: boolean; size?: number }> = ({ path, clickAt, hand = false, size = 54 }) => {
  const frame = useCurrentFrame();
  let x = path[0].x;
  let y = path[0].y;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    if (frame >= a.at) {
      const p = interpolate(frame, [a.at, b.at], [0, 1], { ...clamp, easing: inOut });
      const bow = Math.sin(p * Math.PI) * 60; // trayectoria curva
      x = a.x + (b.x - a.x) * p + bow * 0.4;
      y = a.y + (b.y - a.y) * p - bow;
    }
  }
  const press = clickAt === undefined ? 1 : interpolate(frame, [clickAt, clickAt + 2, clickAt + 5], [1, 0.85, 1], clamp);
  const vis = prog(frame, path[0].at, 5);
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ position: "absolute", left: x, top: y, opacity: vis, transform: `scale(${press})`, transformOrigin: "0 0", filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.35))" }}>
      {hand ? (
        <path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10h.5V3.5a1.5 1.5 0 0 1 3 0V10h.5V5a1.5 1.5 0 0 1 3 0v8.5c0 4-2.6 7-6.5 7h-1c-2 0-3.4-.9-4.5-2.4L4 14.5a1.6 1.6 0 0 1 2.4-2L9 15z" fill="#FFFFFF" stroke="#000" strokeWidth={1.2} strokeLinejoin="round" />
      ) : (
        <path d="M4 2 L4 19 L8.5 14.8 L11.5 21.5 L14.3 20.3 L11.3 13.7 L17.5 13.5 Z" fill="#000" stroke="#FFF" strokeWidth={1.4} strokeLinejoin="round" />
      )}
    </svg>
  );
};

/** Onda de tap (r12 1.6 s): anillo que crece de ~1.3× a ~2.5× el botón y se desvanece en ~14 f. */
export const TapRipple: React.FC<{ at: number; x: number; y: number; size?: number; color?: string }> = ({ at, x, y, size = 200, color = "rgba(255,255,255,0.7)" }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const p = prog(frame, at, 14, outCubic);
  const d = size * (0.65 + 0.6 * p) * 2;
  return <div style={{ position: "absolute", left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: "50%", border: `2.5px solid ${color}`, opacity: 1 - p, boxShadow: `0 0 30px ${color}` }} />;
};

/* ---------- Diagrama ---------- */
/**
 * Nodos unidos por una línea azul que se dibuja (cat. 10, r01 16.5 s 'Traders → Loyalty Points').
 * Las tarjetas son blancas, radio 20, inclinadas en 3D; la cámara viaja con `camera`.
 */
export const NodeFlow: React.FC<{ nodes: { text: string; at: number; x: number; y: number }[]; lineColor?: string; camera?: { from: [number, number, number]; to: [number, number, number]; at: number; len: number } }> = ({
  nodes, lineColor = C.accent, camera,
}) => {
  const frame = useCurrentFrame();
  const cp = camera ? prog(frame, camera.at, camera.len, inOut) : 0;
  const cam = camera ? camera.from.map((v, i) => v + (camera.to[i] - v) * cp) : [0, 0, 1];
  return (
    <AbsoluteFill style={{ perspective: 2000 }}>
      <AbsoluteFill style={{ transform: `translate(${cam[0]}px, ${cam[1]}px) scale(${cam[2]}) rotateX(16deg) rotateZ(-4deg)` }}>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {nodes.slice(1).map((n, i) => {
            const a = nodes[i];
            const p = prog(frame, n.at - 10, 14, inOut);
            const d = `M ${a.x} ${a.y} C ${a.x} ${(a.y + n.y) / 2}, ${n.x} ${(a.y + n.y) / 2}, ${n.x} ${n.y}`;
            return <path key={i} d={d} stroke={lineColor} strokeWidth={5} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} style={{ filter: `drop-shadow(0 0 8px ${lineColor})` }} />;
          })}
        </svg>
        {nodes.map((n, i) => (
          <div key={i} style={{ position: "absolute", left: n.x, top: n.y, transform: "translate(-50%, -50%)", ...focusIn(frame, n.at, undefined, { dy: 30, len: 9 }) }}>
            <div style={{ padding: "30px 54px", borderRadius: 20, background: "#FFFFFF", boxShadow: `inset 0 0 0 1.5px ${C.line}, 0 24px 50px rgba(35,79,204,0.16)`, fontFamily: POPPINS, fontWeight: 500, fontSize: 46, color: C.label, whiteSpace: "nowrap" }}>{n.text}</div>
          </div>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ---------- Transiciones y cierre ---------- */
/** Barrido de luz/vidrio diagonal que cruza la pantalla (cat. 13). `at` = centro del barrido; dura ~12 f. */
export const LightSweep: React.FC<{ at: number; len?: number; color?: string }> = ({ at, len = 12, color = "rgba(255,255,255,0.9)" }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at - len / 2, at + len / 2], [0, 1], { ...clamp, easing: inOut });
  if (p <= 0 || p >= 1) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: -600, left: -900 + p * 2900, width: 380, height: 3200, transform: "rotate(22deg)", background: `linear-gradient(90deg, rgba(255,255,255,0) 0%, ${color} 50%, rgba(255,255,255,0) 100%)`, filter: "blur(30px)" }} />
    </AbsoluteFill>
  );
};

/** Blur de paso entre escenas: la escena saliente se desenfoca 0→`max` px en `len` f antes de `cut`; la entrante enfoca. */
export const blurPass = (frame: number, cut: number, len = 6, max = 30) =>
  frame < cut ? interpolate(frame, [cut - len, cut], [0, max], clamp) : interpolate(frame, [cut, cut + len], [max, 0], { ...clamp, easing: outExpo });

/** End card (cat. 12): logo/nombre centrado al ~50% sobre el color de marca + tagline a ~1/3 del tamaño. Entra blur → foco con barrido de luz. */
export const EndCard: React.FC<{ at: number; name: React.ReactNode; tagline?: string; bg?: string; color?: string; font?: string; size?: number }> = ({
  at, name, tagline, bg = C.accent, color = C.white, font = POPPINS, size = 120,
}) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: bg, alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center", marginTop: -40 }}>
        <div style={{ fontFamily: font, fontWeight: 700, fontSize: size, letterSpacing: "-0.04em", color, ...focusIn(frame, at, undefined, { dy: 0, len: 14, blur: 40 }) }}>{name}</div>
        {tagline && <div style={{ marginTop: 60, fontFamily: font, fontWeight: 500, fontSize: size * 0.3, color, opacity: 0.85, ...focusIn(frame, at + 10, undefined, { dy: 20, len: 10 }) }}>{tagline}</div>}
      </div>
      <LightSweep at={at + 12} len={16} color="rgba(255,255,255,0.35)" />
    </AbsoluteFill>
  );
};

/** Partículas suaves (polvo de luz) para fondos oscuros: semilla fija, deriva lenta. */
export const Dust: React.FC<{ n?: number; color?: string }> = ({ n = 40, color = "rgba(140,190,255,0.7)" }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      {Array.from({ length: n }).map((_, i) => {
        const x = random(`dx${i}`) * 1080;
        const y = (random(`dy${i}`) * 1920 - frame * (0.3 + random(`dv${i}`) * 0.6) + 1920) % 1920;
        const s = 2 + random(`ds${i}`) * 4;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: color, opacity: 0.3 + random(`do${i}`) * 0.5, filter: "blur(1px)" }} />;
      })}
    </AbsoluteFill>
  );
};
