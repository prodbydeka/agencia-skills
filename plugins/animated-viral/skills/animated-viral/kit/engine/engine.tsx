// Animated Viral engine (MarLeads). Each shot is drawn frame by frame on a 1080x1920 canvas:
// big things with light, volume and texture, a camera that travels inside the place, everything timed to the words.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

export const W = 1080, H = 1920, FPS = 30;
export type G = CanvasRenderingContext2D;
export type Draw = (g: G, t: number) => void;

/* ---------- the canvas ---------- */
export const Canvas: React.FC<{ draw: Draw; style?: React.CSSProperties }> = ({ draw, style }) => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, W, H);
    draw(g, frame / FPS);
  }, [frame, draw]);
  return (
    <AbsoluteFill style={style}>
      <canvas ref={ref} width={W} height={H} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};

/* ---------- time and easing ---------- */
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** 0→1 as t goes from a to b (linear, clamped). */
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a || 1e-6));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeIn = (x: number) => x * x * x;
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const overshoot = (x: number, k = 1.6) => 1 + (k + 1) * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2);
export const mix = (a: number, b: number, x: number) => a + (b - a) * x;
/** Keyframes [[t, value], ...] with ease-in-out between them. */
export const keys = (t: number, k: [number, number][], ease = easeInOut) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return mix(k[i - 1][1], k[i][1], ease(seg(t, k[i - 1][0], k[i][0])));
  return k[k.length - 1][1];
};
/** Deterministic random 0..1 from a seed string/number. */
export const rnd = (s: string | number) => {
  let h = 2166136261;
  const str = String(s);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  h += h << 13; h ^= h >>> 7; h += h << 3; h ^= h >>> 17; h += h << 5;
  return ((h >>> 0) % 100000) / 100000;
};

/* ---------- words → times (the voice drives everything) ---------- */
export type Word = { text: string; startMs: number; endMs: number };
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]/g, "");
export const voice = (words: Word[]) => {
  const n = words.map((w) => norm(w.text));
  /** start time (s) of `word`, the k-th occurrence (1-based), optionally searching after the occurrence of `after`. */
  const at = (word: string, k = 1, after?: string) => {
    let from = 0;
    if (after) { const i = n.indexOf(norm(after)); if (i >= 0) from = i + 1; }
    let c = 0;
    for (let i = from; i < n.length; i++) if (n[i] === norm(word) && ++c === k) return words[i].startMs / 1000;
    throw new Error(`word not found: ${word} (${k}) after ${after ?? "-"}`);
  };
  const end = (word: string, k = 1, after?: string) => {
    const s = at(word, k, after);
    const i = words.findIndex((w) => w.startMs / 1000 === s);
    return words[i].endMs / 1000;
  };
  const total = words[words.length - 1].endMs / 1000;
  return { at, end, total };
};

/* ---------- camera ---------- */
export type Cam = { x: number; y: number; z: number; r?: number };
/** Put the world point (x,y) at the screen centre, zoom z, rotation r (deg). Use inside g.save()/g.restore(). */
export const camera = (g: G, c: Cam) => {
  g.translate(W / 2, H / 2);
  g.scale(c.z, c.z);
  if (c.r) g.rotate((c.r * Math.PI) / 180);
  g.translate(-c.x, -c.y);
};
/** Camera from keyframes: each key {t, x, y, z, r}. */
export const camKeys = (t: number, k: (Cam & { t: number })[]): Cam => ({
  x: keys(t, k.map((p) => [p.t, p.x])), y: keys(t, k.map((p) => [p.t, p.y])),
  z: keys(t, k.map((p) => [p.t, p.z])), r: keys(t, k.map((p) => [p.t, p.r ?? 0])),
});
/** Tiny handheld drift so nothing is ever perfectly still. */
export const drift = (t: number, amp = 6) => ({ x: Math.sin(t * 0.7) * amp, y: Math.cos(t * 0.53) * amp * 0.7 });

/* ---------- offscreen helpers ---------- */
const off = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
};
const cache = new Map<string, HTMLCanvasElement>();
const cached = (key: string, w: number, h: number, paint: (g: G) => void) => {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = off(w, h);
  paint(c.getContext("2d")!);
  cache.set(key, c);
  return c;
};

/* ---------- light (additive) ---------- */
export const RGB = {
  fire: "255,140,45", ember: "255,170,80", warm: "255,214,160", white: "245,248,255", sky: "150,210,255",
  turq: "60,220,215", celeste: "110,205,245", violet: "170,130,255", red: "255,70,60", gold: "255,205,110", green: "120,230,150",
};
const haloTex = (rgb: string) => cached(`halo:${rgb}`, 128, 128, (c) => {
  const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.12, `rgba(${rgb},0.95)`); gr.addColorStop(0.35, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
});
/** Soft additive glow at (x,y), size = diameter. */
export const glow = (g: G, x: number, y: number, size: number, rgb = RGB.warm, a = 1) => {
  if (a <= 0.003 || size < 1) return;
  g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha *= Math.min(1, a);
  g.drawImage(haloTex(rgb), x - size / 2, y - size / 2, size, size);
  g.restore();
};
/** Broad, colour-only light wash (no white core). */
export const wash = (g: G, x: number, y: number, r: number, rgb: string, a: number) => {
  if (a <= 0.003) return;
  g.save(); g.globalCompositeOperation = "lighter";
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
};
/** Light rays from a point (god rays), slowly turning. */
export const rays = (g: G, x: number, y: number, len: number, n: number, rgb: string, a: number, rot = 0, width = 0.12) => {
  if (a <= 0.003) return;
  g.save(); g.globalCompositeOperation = "lighter"; g.translate(x, y); g.rotate(rot);
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + rnd(`ray${i}`) * 0.3;
    const w = width * (0.6 + rnd(`rw${i}`) * 0.8);
    const L = len * (0.6 + rnd(`rl${i}`) * 0.5);
    const gr = g.createLinearGradient(0, 0, Math.cos(ang) * L, Math.sin(ang) * L);
    gr.addColorStop(0, `rgba(${rgb},${a * 0.55})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0);
    g.lineTo(Math.cos(ang - w) * L, Math.sin(ang - w) * L); g.lineTo(Math.cos(ang + w) * L, Math.sin(ang + w) * L); g.closePath(); g.fill();
  }
  g.restore();
};
/** Window/sky beams falling diagonally. */
export const beams = (g: G, x: number, y: number, ang: number, n: number, rgb: string, a: number, t: number, spread = 260) => {
  g.save(); g.globalCompositeOperation = "lighter"; g.translate(x, y); g.rotate(ang);
  for (let i = 0; i < n; i++) {
    const bx = (i - (n - 1) / 2) * (spread / n) + Math.sin(t * 0.4 + i) * 10;
    const w = 50 + rnd(`bm${i}`) * 90, al = a * (0.5 + 0.5 * Math.sin(t * 0.8 + i * 1.7));
    const gr = g.createLinearGradient(0, 0, 0, 2400);
    gr.addColorStop(0, `rgba(${rgb},${al * 0.35})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(bx - w / 2, 0, w, 2400);
  }
  g.restore();
};
/** Flash with a ring that opens: u = seconds since it started. */
export const flash = (g: G, x: number, y: number, u: number, size = 1400, rgb = RGB.white) => {
  if (u < 0 || u > 1.5) return;
  const o = 1 - Math.exp(-u * 3);
  g.save(); g.globalCompositeOperation = "lighter";
  const R = size * (0.2 + o * 0.8);
  const gr = g.createRadialGradient(x, y, 0, x, y, R);
  gr.addColorStop(0, `rgba(255,255,255,${0.9 * Math.exp(-u * 3.5)})`); gr.addColorStop(0.45, `rgba(${rgb},${0.4 * Math.exp(-u * 3)})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
  g.strokeStyle = `rgba(${rgb},${0.5 * Math.exp(-u * 2.5)})`; g.lineWidth = 20 * Math.exp(-u * 2); g.beginPath(); g.arc(x, y, R * 0.9, 0, Math.PI * 2); g.stroke();
  g.restore();
};

/* ---------- fills ---------- */
export const vgrad = (g: G, y0: number, y1: number, stops: string[], x0 = -2000, x1 = 3000) => {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => gr.addColorStop(i / Math.max(1, stops.length - 1), s));
  g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
};
export const rgrad = (g: G, x: number, y: number, r: number, stops: string[]) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach((s, i) => gr.addColorStop(i / Math.max(1, stops.length - 1), s));
  return gr;
};
export const shadow = (g: G, x: number, y: number, rx: number, ry: number, a = 0.45) => {
  g.save();
  const gr = g.createRadialGradient(x, y, 0, x, y, rx);
  gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.scale(1, ry / rx); g.beginPath(); g.arc(x, y * (rx / ry), rx, 0, Math.PI * 2); g.fill();
  g.restore();
};
export const roundRect = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
/** Brushed metal fill for the current path (vertical gradient between y0,y1). */
export const metal = (g: G, y0: number, y1: number, tint = "200,210,220") => {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, `rgb(${tint})`); gr.addColorStop(0.35, "#f4f7fa"); gr.addColorStop(0.55, `rgb(${tint})`); gr.addColorStop(1, "#5a6570");
  g.fillStyle = gr; g.fill();
};
/** Glass over the current path: faint body + edge highlight. */
export const glass = (g: G, x0: number, x1: number, a = 0.5) => {
  g.save();
  const gr = g.createLinearGradient(x0, 0, x1, 0);
  gr.addColorStop(0, `rgba(255,255,255,${0.22 * a})`); gr.addColorStop(0.15, `rgba(200,235,255,${0.05 * a})`); gr.addColorStop(0.85, `rgba(200,235,255,${0.05 * a})`); gr.addColorStop(1, `rgba(255,255,255,${0.25 * a})`);
  g.fillStyle = gr; g.fill(); g.strokeStyle = `rgba(255,255,255,${0.6 * a})`; g.lineWidth = 4; g.stroke();
  g.restore();
};

/* ---------- textures ---------- */
/** Blotchy noise (organic). Draw with multiply/overlay at low alpha. */
export const blotches = (seed = "b", size = 512) => cached(`blot:${seed}:${size}`, size, size, (c) => {
  c.fillStyle = "#808080"; c.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const x = rnd(`${seed}x${i}`) * size, y = rnd(`${seed}y${i}`) * size, r = 8 + rnd(`${seed}r${i}`) * 60, v = Math.round(60 + rnd(`${seed}v${i}`) * 130);
    const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},0.5)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
    c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
});
/** Fur strokes texture tile in a base colour. */
export const furTex = (base: string, dark: string, light: string, seed = "f", size = 384) => cached(`fur:${base}:${seed}`, size, size, (c) => {
  c.fillStyle = base; c.fillRect(0, 0, size, size);
  c.lineCap = "round";
  for (let i = 0; i < 2600; i++) {
    const x = rnd(`${seed}a${i}`) * size, y = rnd(`${seed}b${i}`) * size, l = 6 + rnd(`${seed}c${i}`) * 14, ang = -1.2 + rnd(`${seed}d${i}`) * 0.5;
    c.strokeStyle = rnd(`${seed}e${i}`) > 0.5 ? dark : light; c.globalAlpha = 0.25 + rnd(`${seed}g${i}`) * 0.35; c.lineWidth = 1.2 + rnd(`${seed}h${i}`) * 1.6;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); c.stroke();
  }
});
/** Fill the current path with a texture pattern (scaled), under a shading gradient. */
export const texFill = (g: G, tex: HTMLCanvasElement, scale = 1) => {
  const p = g.createPattern(tex, "repeat")!;
  if (scale !== 1 && (p as CanvasPattern).setTransform) (p as CanvasPattern).setTransform(new DOMMatrix().scale(scale));
  g.fillStyle = p; g.fill();
};
/** Shade the current path: light from top-left, dark bottom-right (volume). */
export const volume = (g: G, x: number, y: number, r: number, light = 0.35, dark = 0.5) => {
  g.save(); g.clip();
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.25);
  gr.addColorStop(0, `rgba(255,255,255,${light})`); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gr.addColorStop(1, `rgba(0,0,0,${dark})`);
  g.fillStyle = gr; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
  g.restore();
};
/** Rim light along the current path (stroke, additive). */
export const rim = (g: G, rgb: string, a = 0.6, w = 6) => {
  g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = `rgba(${rgb},${a})`; g.lineWidth = w; g.filter = "blur(3px)"; g.stroke(); g.restore();
};

/* ---------- nature ---------- */
/** One flame tongue at (x,y) base, height h, width w, flickering with t. */
/** Pre-rendered flame sprites (blur baked in): 6 shapes × 8 sway steps, drawn scaled. Fast enough for hundreds per frame. */
const FW = 128, FH = 256;
const flameSprite = (v: number, step: number) => cached(`flame:${v}:${step}`, FW, FH, (c) => {
  const sway = Math.sin((step / 8) * Math.PI * 2) * FW * 0.12 + (rnd(`fv${v}`) - 0.5) * FW * 0.15;
  const x = FW / 2, y = FH - 6, w = FW * 0.62, h = FH * (0.82 + rnd(`fh${v}`) * 0.16);
  c.globalCompositeOperation = "lighter"; c.filter = "blur(3px)";
  const layer = (sc: number, c0: string, c1: string) => {
    const gr = c.createLinearGradient(0, y, 0, y - h * sc);
    gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    c.fillStyle = gr; c.beginPath(); c.moveTo(x - w * sc / 2, y);
    c.bezierCurveTo(x - w * sc * 0.6, y - h * sc * 0.45, x + sway - w * 0.1, y - h * sc * 0.7, x + sway, y - h * sc);
    c.bezierCurveTo(x + sway + w * 0.1, y - h * sc * 0.7, x + w * sc * 0.6, y - h * sc * 0.45, x + w * sc / 2, y); c.closePath(); c.fill();
  };
  layer(1, "rgba(230,70,25,0.7)", "rgba(160,20,10,0)");
  layer(0.68, "rgba(255,150,50,0.75)", "rgba(255,100,30,0)");
  layer(0.38, "rgba(255,235,170,0.85)", "rgba(255,190,80,0)");
});
export const flame = (g: G, x: number, y: number, h: number, w: number, t: number, seed: number, a = 1) => {
  if (a <= 0.01) return;
  const f = 0.82 + 0.18 * Math.sin(t * 9 + seed * 3.1) + 0.08 * Math.sin(t * 23 + seed);
  const v = Math.abs(Math.round(seed)) % 6, step = Math.floor(((t * 10 + seed * 1.7) % 8 + 8) % 8);
  const H2 = h * f;
  g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha *= a * 0.9;
  glow(g, x, y - H2 * 0.35, w * 2.6, RGB.fire, 0.3);
  g.drawImage(flameSprite(v, step), x - w / 2 / 0.62 * 1, y - H2 * (FH / (FH - 6)), w / 0.62, H2 * (FH / (FH - 6)));
  g.restore();
};
/** Rising embers in an area. */
export const embers = (g: G, t: number, n: number, x0: number, y0: number, w: number, h: number, seed = "em", rgb = RGB.ember, speed = 120) => {
  g.save(); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < n; i++) {
    const sp = speed * (0.5 + rnd(`${seed}s${i}`));
    const x = x0 + rnd(`${seed}x${i}`) * w + Math.sin(t * 2 + i) * 18;
    const y = y0 + (((rnd(`${seed}y${i}`) * h - t * sp) % h) + h) % h;
    const r = 1.5 + rnd(`${seed}r${i}`) * 3.5, a = 0.4 + 0.6 * Math.abs(Math.sin(t * 5 + i));
    g.fillStyle = `rgba(${rgb},${a})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.restore();
};
/** Soft smoke clouds drifting. */
export const smoke = (g: G, t: number, n: number, x0: number, y0: number, w: number, h: number, rgb = "60,45,45", a = 0.35, seed = "sm") => {
  for (let i = 0; i < n; i++) {
    const x = x0 + ((rnd(`${seed}x${i}`) * w + t * (20 + rnd(`${seed}v${i}`) * 30)) % (w + 400)) - 200;
    const y = y0 + rnd(`${seed}y${i}`) * h - t * 15;
    const r = 180 + rnd(`${seed}r${i}`) * 260;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
};
export const stars = (g: G, t: number, n: number, x0: number, y0: number, w: number, h: number, seed = "st") => {
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd(`${seed}x${i}`) * w, y = y0 + rnd(`${seed}y${i}`) * h, r = 0.6 + rnd(`${seed}r${i}`) * 2;
    g.fillStyle = `rgba(255,255,255,${(0.3 + 0.7 * Math.abs(Math.sin(t * (0.5 + rnd(`${seed}t${i}`)) + i))) * (0.3 + rnd(`${seed}o${i}`) * 0.7)})`;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
};
/** A pine tree (layered, shaded). burn 0..1 turns it into a black silhouette with flames. */
export const pine = (g: G, x: number, y: number, h: number, t: number, seed: number, opts: { green?: string; dark?: string; burn?: number; snow?: number } = {}) => {
  const { green = "#2E6B3F", dark = "#163A24", burn = 0, snow = 0 } = opts;
  const w = h * 0.42;
  g.fillStyle = burn > 0.5 ? "#140a08" : "#3B2416";
  g.fillRect(x - w * 0.05, y - h * 0.15, w * 0.1, h * 0.17);
  for (let k = 0; k < 4; k++) {
    const ty = y - h * 0.12 - k * h * 0.22, tw = w * (1 - k * 0.2), th = h * 0.42;
    g.beginPath(); g.moveTo(x, ty - th); g.lineTo(x + tw / 2, ty); g.quadraticCurveTo(x, ty + th * 0.08, x - tw / 2, ty); g.closePath();
    if (burn > 0.5) { g.fillStyle = "#120806"; g.fill(); }
    else {
      const gr = g.createLinearGradient(x - tw / 2, 0, x + tw / 2, 0); gr.addColorStop(0, dark); gr.addColorStop(0.55, green); gr.addColorStop(1, dark);
      g.fillStyle = gr; g.fill();
      if (snow > 0) { g.save(); g.clip(); g.fillStyle = `rgba(245,250,255,${0.85 * snow})`; g.beginPath(); g.ellipse(x - tw * 0.1, ty - th * 0.75, tw * 0.3, th * 0.2, 0, 0, 7); g.fill(); g.restore(); }
    }
  }
  if (burn > 0) for (let k = 0; k < 4; k++) flame(g, x + (rnd(seed * 7 + k) - 0.5) * w * 0.5, y - h * 0.1 - k * h * 0.2, h * 0.42, w * 0.5, t, seed * 4 + k, burn);
};
