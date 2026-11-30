// Characters drawn with the engine: toy-like but with fur, volume, rim light and shadows.
import { G, RGB, blotches, furTex, glow, rnd, roundRect, rim, shadow, texFill, volume } from "./engine";

export type PawState = "plain" | "burn" | "bandage" | "sheet" | "healed";
const FUR = { base: "#4A2F1E", dark: "#24150C", light: "#8A5E3C" };
const padColor = (s: PawState, heal = 0) =>
  s === "burn" ? `rgb(${190 - 20 * heal},${55 + 120 * heal},${45 + 110 * heal})` : s === "healed" ? "#D99A92" : s === "sheet" ? "#DCE8EE" : s === "bandage" ? "#FFFFFF" : "#2A1A12";

const furry = (g: G, path: () => void, cx: number, cy: number, r: number, rimRgb?: string) => {
  path(); texFill(g, furTex(FUR.base, FUR.dark, FUR.light, "bear"), 0.9);
  path(); volume(g, cx, cy, r, 0.22, 0.55);
  if (rimRgb) {
    // back light only on the upper-right edge: an inner gradient clipped to the shape
    g.save(); path(); g.clip(); g.globalCompositeOperation = "lighter";
    const gr = g.createLinearGradient(cx + r * 0.55, cy, cx + r * 1.05, cy - r * 0.2);
    gr.addColorStop(0, `rgba(${rimRgb},0)`); gr.addColorStop(1, `rgba(${rimRgb},0.5)`);
    g.fillStyle = gr; g.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); g.restore();
  }
};
void rim;
const ell = (g: G, x: number, y: number, rx: number, ry: number, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };

/** Paw sole facing camera (pad + 4 toes). heal 0..1 blends a burn towards healthy pink. */
export const sole = (g: G, x: number, y: number, s: number, state: PawState, t: number, heal = 0) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  ell(g, 0, 0, 62, 70); g.fillStyle = FUR.base; g.fill(); ell(g, 0, 0, 62, 70); volume(g, 0, 0, 70, 0.15, 0.5);
  const pc = padColor(state, heal);
  const pad = (px: number, py: number, rx: number, ry: number) => {
    ell(g, px, py, rx, ry); g.fillStyle = pc; g.fill();
    ell(g, px, py, rx, ry); volume(g, px, py, Math.max(rx, ry), 0.35, 0.35);
    if (state === "sheet") { g.strokeStyle = "rgba(120,150,170,0.8)"; g.lineWidth = 2; ell(g, px, py, rx, ry); g.stroke(); }
  };
  pad(0, 16, 40, 34);
  [-38, -14, 14, 38].map((dx, i) => pad(dx, -40 - (i === 1 || i === 2 ? 10 : 0), 14, 13));
  if (state === "burn" && heal < 0.9) glow(g, 0, 10, 170, RGB.red, (0.55 + 0.2 * Math.sin(t * 5)) * (1 - heal));
  g.restore();
};

/**
 * Bear. pose: "sit" (front, hind soles facing camera, front paws up), "stand" (side, walking), "lie" (side, asleep on a table).
 * walk: phase in seconds for the stand pose. belly: 0..1 warm glow with a cub silhouette.
 */
export const bear = (g: G, x: number, y: number, s: number, t: number, o: { pose?: "sit" | "stand" | "lie"; paws?: PawState; heal?: number; eyes?: "open" | "closed"; walk?: number; belly?: number; flip?: boolean; rimRgb?: string; head?: number } = {}) => {
  const { pose = "sit", paws = "plain", heal = 0, eyes = "open", walk = 0, belly = 0, flip = false, rimRgb = RGB.fire, head = 0 } = o;
  const br = 1 + 0.012 * Math.sin(t * 2.2 + x);
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s * br);
  if (pose === "sit") {
    shadow(g, 0, 10, 260, 60, 0.55);
    furry(g, () => ell(g, 0, -170, 170, 175), 0, -170, 180, rimRgb);
    ell(g, 0, -150, 100, 115); g.fillStyle = "rgba(150,105,70,0.35)"; g.fill();
    if (belly > 0) { glow(g, 0, -140, 300, RGB.gold, 0.8 * belly); g.save(); g.globalAlpha = 0.55 * belly; ell(g, 0, -135, 40, 30); g.fillStyle = "#6B4A2E"; g.fill(); ell(g, 30, -158, 16, 14); g.fill(); g.restore(); }
    // hind legs with soles up
    for (const side of [-1, 1]) {
      furry(g, () => ell(g, side * 130, -40, 85, 70, side * 0.25), side * 130, -40, 90);
      sole(g, side * 150, -40, 0.78, paws, t, heal);
    }
    // front paws resting on the belly
    for (const side of [-1, 1]) {
      furry(g, () => ell(g, side * 105, -175, 48, 92, side * 0.35), side * 105, -175, 92);
      ell(g, side * 78, -98, 34, 24, side * 0.3); g.fillStyle = FUR.dark; g.fill();
    }
    bearHead(g, 0, -380 + Math.sin(t * 1.3) * 4, 1, eyes, head, rimRgb);
  } else if (pose === "stand") {
    const step = (k: number) => Math.sin(walk * 6 + k * Math.PI) * 18;
    shadow(g, 0, 8, 300, 50, 0.5);
    for (const [lx, k] of [[-150, 0], [-80, 1], [90, 1], [160, 0]] as [number, number][]) {
      furry(g, () => { roundRect(g, lx - 34 + step(k), -170, 68, 172, 32); }, lx, -90, 90);
      ell(g, lx + step(k), -2, 40, 14); g.fillStyle = padColor(paws, heal); g.fill();
    }
    furry(g, () => ell(g, 0, -230, 240, 130), 0, -230, 240, rimRgb);
    if (belly > 0) glow(g, -10, -190, 300, RGB.gold, 0.7 * belly);
    bearHead(g, 230, -300 + Math.sin(walk * 6) * 5, 0.9, eyes, 0, rimRgb, true);
  } else {
    // lying on its side, asleep, one hind sole towards camera
    shadow(g, 0, 10, 320, 50, 0.45);
    furry(g, () => ell(g, 0, -110, 280, 115), 0, -110, 280, rimRgb);
    furry(g, () => ell(g, -230, -60, 80, 60), -230, -60, 80);
    sole(g, -290, -55, 0.75, paws, t, heal);
    bearHead(g, 250, -120, 0.85, "closed", 0.3, rimRgb, true);
  }
  g.restore();
};
const bearHead = (g: G, x: number, y: number, s: number, eyes: "open" | "closed", tilt: number, rimRgb: string, side = false) => {
  g.save(); g.translate(x, y); g.rotate(tilt * 0.3); g.scale(s, s);
  for (const ex of [-82, 82]) { furry(g, () => ell(g, ex, -88, 42, 40), ex, -88, 42); ell(g, ex, -86, 20, 18); g.fillStyle = "#7A5236"; g.fill(); }
  furry(g, () => ell(g, 0, 0, 128, 118), 0, 0, 128, rimRgb);
  ell(g, side ? 40 : 0, 44, 62, 48); g.fillStyle = "#B88A62"; g.fill(); ell(g, side ? 40 : 0, 44, 62, 48); volume(g, side ? 40 : 0, 44, 60, 0.3, 0.25);
  ell(g, side ? 52 : 0, 22, 24, 16); g.fillStyle = "#140C08"; g.fill(); ell(g, (side ? 52 : 0) - 7, 17, 7, 4); g.fillStyle = "rgba(255,255,255,0.5)"; g.fill();
  if (eyes === "open") {
    for (const ex of side ? [10, 70] : [-42, 42]) { ell(g, ex, -24, 11, 12); g.fillStyle = "#0E0806"; g.fill(); ell(g, ex - 3, -28, 3.5, 3.5); g.fillStyle = "rgba(255,255,255,0.85)"; g.fill(); }
  } else {
    g.strokeStyle = "#0E0806"; g.lineWidth = 6; g.lineCap = "round";
    for (const ex of side ? [10, 70] : [-42, 42]) { g.beginPath(); g.arc(ex, -28, 12, 0.2, Math.PI - 0.2); g.stroke(); }
  }
  g.restore();
};

/** Mountain-lion cub, sitting, side view. */
export const cub = (g: G, x: number, y: number, s: number, t: number, burned = true) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 0, 6, 150, 30, 0.5);
  const tan = (p: () => void, cx: number, cy: number, r: number) => { p(); texFill(g, furTex("#C59460", "#8A5E34", "#E7C090", "cub"), 0.8); p(); volume(g, cx, cy, r, 0.25, 0.45); };
  g.strokeStyle = "#B08050"; g.lineWidth = 22; g.lineCap = "round"; g.beginPath(); g.moveTo(90, -30); g.quadraticCurveTo(170, -40 + Math.sin(t * 2) * 10, 150, -110); g.stroke();
  tan(() => ell(g, 20, -80, 110, 80), 20, -80, 110);
  for (const lx of [-50, 10]) { tan(() => roundRect(g, lx - 18, -60, 36, 62, 16), lx, -30, 40); ell(g, lx, 0, 22, 9); g.fillStyle = burned ? "#C0392B" : "#3A2416"; g.fill(); }
  g.save(); g.translate(-70, -170);
  for (const ex of [-40, 40]) { g.beginPath(); g.moveTo(ex - 22, -40); g.lineTo(ex * 1.15, -88); g.lineTo(ex + 22, -40); g.closePath(); g.fillStyle = "#B8854F"; g.fill(); }
  tan(() => ell(g, 0, 0, 70, 64), 0, 0, 70);
  ell(g, 0, 28, 36, 24); g.fillStyle = "#F0DBBB"; g.fill();
  for (const ex of [-24, 24]) { ell(g, ex, -10, 8, 9); g.fillStyle = "#120A06"; g.fill(); }
  g.beginPath(); g.moveTo(-8, 16); g.lineTo(8, 16); g.lineTo(0, 26); g.closePath(); g.fillStyle = "#6E3A2C"; g.fill();
  g.restore();
  g.restore();
};

/** Dog lying on its side (golden), optional dressing on the front leg. */
export const dog = (g: G, x: number, y: number, s: number, t: number, dressing = 1) => {
  g.save(); g.translate(x, y); g.scale(s, s);
  shadow(g, 0, 8, 300, 40, 0.4);
  const gold = (p: () => void, cx: number, cy: number, r: number) => { p(); texFill(g, furTex("#D9A465", "#A8743E", "#F2C88E", "dog"), 0.8); p(); volume(g, cx, cy, r, 0.3, 0.4); };
  g.strokeStyle = "#C99050"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.moveTo(240, -70); g.quadraticCurveTo(320, -120 + Math.sin(t * 7) * 30, 330, -180 + Math.sin(t * 7) * 30); g.stroke();
  gold(() => ell(g, 40, -90, 250, 95), 40, -90, 250);
  for (const lx of [-120, 170]) gold(() => roundRect(g, lx - 30, -60, 150, 56, 26), lx, -30, 80);
  if (dressing > 0) {
    g.save(); g.globalAlpha = dressing; roundRect(g, -110, -66, 110, 66, 14);
    const gr = g.createLinearGradient(-110, -66, 0, 0); gr.addColorStop(0, "rgba(230,245,250,0.95)"); gr.addColorStop(1, "rgba(150,215,230,0.85)"); g.fillStyle = gr; g.fill();
    g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 3; g.stroke();
    for (let i = 0; i < 6; i++) { g.strokeStyle = "rgba(100,180,200,0.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-104 + i * 18, -62); g.lineTo(-104 + i * 18, -4); g.stroke(); }
    glow(g, -55, -33, 180, RGB.turq, 0.35 * dressing);
    g.restore();
  }
  g.save(); g.translate(-250, -150);
  gold(() => ell(g, 30, 60, 50, 90, 0.5), 30, 60, 90);
  gold(() => ell(g, 0, 0, 105, 96), 0, 0, 105);
  ell(g, -70, 30, 60, 42); g.fillStyle = "#F1D3A6"; g.fill();
  ell(g, -110, 18, 20, 14); g.fillStyle = "#1A100A"; g.fill();
  ell(g, -38, -22, 11, 12); g.fillStyle = "#120A06"; g.fill(); ell(g, -41, -26, 3.5, 3.5); g.fillStyle = "#fff"; g.fill();
  g.restore();
  g.restore();
};

/** Toy-like person (vet): round head, dot eyes, white coat. facing: 1 right, -1 left. arm: raise angle of the right arm (deg). */
export const vet = (g: G, x: number, y: number, s: number, t: number, o: { arm?: number; hair?: string; skin?: string; coat?: string } = {}) => {
  const { arm = 10, hair = "#3A2416", skin = "#EBC2A0", coat = "#F4F8FA" } = o;
  g.save(); g.translate(x, y); g.scale(s, s * (1 + 0.006 * Math.sin(t * 2)));
  shadow(g, 0, 6, 150, 30, 0.45);
  roundRect(g, -70, -170, 50, 172, 22); g.fillStyle = "#2B3A4A"; g.fill(); roundRect(g, 20, -170, 50, 172, 22); g.fill();
  g.beginPath(); g.moveTo(-110, -150); g.quadraticCurveTo(-120, -420, 0, -440); g.quadraticCurveTo(120, -420, 110, -150); g.closePath();
  const cg = g.createLinearGradient(-110, 0, 110, 0); cg.addColorStop(0, "#C9D6DE"); cg.addColorStop(0.45, coat); cg.addColorStop(1, "#AFC0CB"); g.fillStyle = cg; g.fill();
  g.strokeStyle = "#5A6B78"; g.lineWidth = 6; g.beginPath(); g.moveTo(-40, -400); g.quadraticCurveTo(-60, -300, -10, -280); g.stroke(); ell(g, -8, -276, 12, 12); g.fillStyle = "#9AA8B2"; g.fill();
  for (const [side, ang] of [[-1, 8], [1, arm]] as [number, number][]) {
    g.save(); g.translate(side * 95, -400); g.rotate((-side * ang * Math.PI) / 180);
    roundRect(g, -24, 0, 48, 190, 24); g.fillStyle = coat; g.fill(); roundRect(g, -24, 0, 48, 190, 24); volume(g, 0, 95, 100, 0.2, 0.3);
    ell(g, 0, 200, 24, 24); g.fillStyle = skin; g.fill();
    g.restore();
  }
  g.save(); g.translate(0, -520);
  ell(g, 0, 0, 92, 92); g.fillStyle = skin; g.fill(); ell(g, 0, 0, 92, 92); volume(g, 0, 0, 92, 0.3, 0.3);
  g.beginPath(); g.arc(0, -10, 96, Math.PI * 1.02, Math.PI * 1.98); g.fillStyle = hair; g.fill(); ell(g, 0, -96, 40, 32); g.fill();
  for (const ex of [-32, 32]) { ell(g, ex, 6, 9, 10); g.fillStyle = "#140C08"; g.fill(); }
  g.restore();
  g.restore();
};

/** The biological dressing sheet (translucent, collagen weave), centred at x,y. */
export const sheet = (g: G, x: number, y: number, w: number, h: number, t: number, o: { rot?: number; a?: number; glowA?: number } = {}) => {
  const { rot = 0, a = 1, glowA = 0 } = o;
  if (a <= 0.01) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= a;
  const wave = (u: number) => Math.sin(u * 3 + t * 1.5) * 6;
  g.beginPath(); g.moveTo(-w / 2, -h / 2 + wave(0)); g.lineTo(w / 2, -h / 2 + wave(1)); g.lineTo(w / 2, h / 2 + wave(2)); g.lineTo(-w / 2, h / 2 + wave(3)); g.closePath();
  const gr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, "rgba(240,250,255,0.92)"); gr.addColorStop(0.5, "rgba(200,232,242,0.8)"); gr.addColorStop(1, "rgba(160,210,228,0.88)");
  g.fillStyle = gr; g.fill(); g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = 3; g.stroke();
  g.save(); g.clip();
  g.strokeStyle = "rgba(120,190,215,0.45)"; g.lineWidth = 1.5;
  for (let i = -20; i < 20; i++) { g.beginPath(); g.moveTo(i * 22, -h); g.lineTo(i * 22 + h * 0.4, h); g.stroke(); g.beginPath(); g.moveTo(-w, i * 22); g.lineTo(w, i * 22 + w * 0.1); g.stroke(); }
  g.globalCompositeOperation = "multiply"; g.globalAlpha *= 0.25; g.drawImage(blotches("sheet"), -w / 2, -h / 2, w, h);
  g.restore();
  if (glowA > 0) glow(g, 0, 0, Math.max(w, h) * 2, RGB.celeste, glowA);
  g.restore();
};

/** A fish (tilapia-like), side view, swimming phase t. */
export const fish = (g: G, x: number, y: number, s: number, t: number, o: { light?: boolean; a?: number } = {}) => {
  const { light = false, a = 1 } = o;
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha *= a;
  const sw = Math.sin(t * 8) * 0.15;
  if (light) glow(g, 0, 0, 520, RGB.turq, 0.6);
  g.save(); g.translate(150, 0); g.rotate(sw);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(95, -70); g.quadraticCurveTo(75, 0, 95, 70); g.closePath();
  g.fillStyle = light ? "rgba(120,230,230,0.85)" : "#6E8597"; g.fill(); g.restore();
  g.beginPath(); g.moveTo(-170, 0); g.bezierCurveTo(-120, -95, 80, -110, 160, -10); g.lineTo(160, 10); g.bezierCurveTo(80, 110, -120, 95, -170, 0); g.closePath();
  if (light) { const gr = g.createLinearGradient(0, -100, 0, 100); gr.addColorStop(0, "rgba(190,250,250,0.9)"); gr.addColorStop(1, "rgba(40,170,190,0.85)"); g.fillStyle = gr; g.fill(); }
  else { const gr = g.createLinearGradient(0, -100, 0, 100); gr.addColorStop(0, "#5D7385"); gr.addColorStop(0.45, "#A9BAC6"); gr.addColorStop(1, "#E6EDF1"); g.fillStyle = gr; g.fill(); }
  g.save(); g.clip();
  for (let i = 0; i < 9; i++) { g.strokeStyle = light ? "rgba(255,255,255,0.35)" : "rgba(40,60,75,0.28)"; g.lineWidth = 7; g.beginPath(); g.moveTo(-100 + i * 26, -90); g.quadraticCurveTo(-88 + i * 26, 0, -100 + i * 26, 90); g.stroke(); }
  for (let i = 0; i < 60; i++) { const sx = -140 + rnd(`sc${i}`) * 280, sy = -70 + rnd(`sd${i}`) * 140; g.strokeStyle = light ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.22)"; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, 8, 0.3, 2.8); g.stroke(); }
  g.restore();
  g.beginPath(); g.moveTo(-20, -78); g.quadraticCurveTo(30, -130, 90, -60); g.fillStyle = light ? "rgba(150,240,240,0.7)" : "#7F96A6"; g.fill();
  ell(g, -118, -14, 13, 13); g.fillStyle = "#F4F7F9"; g.fill(); ell(g, -116, -14, 7, 7); g.fillStyle = "#0E1820"; g.fill();
  g.strokeStyle = light ? "rgba(255,255,255,0.5)" : "rgba(30,45,55,0.5)"; g.lineWidth = 4; g.beginPath(); g.arc(-85, 0, 40, -1.2, 1.2); g.stroke();
  g.restore();
};
