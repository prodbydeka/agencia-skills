// Plano 1 · El bosque (0 s → «Un vendaje»). One place, the camera travels: flies in through the fire to the bear,
// a fish of light crosses on «océano», climbs to an aerial view of California on «Thomas», comes down to the ashes on «Entre».
import { G, RGB, camera, drift, easeInOut, easeOut, embers, flame, glow, keys, mix, pine, rnd, seg, smoke, smooth, stars, vgrad, wash } from "../engine/engine";
import { bear, cub, fish } from "../engine/characters";
import { V } from "./voice";

const T = {
  patas: V.at("patas"), oceano: V.at("océano"), thomas: V.at("thomas"), calif: V.at("california"),
  entre: V.at("entre"), tercer: V.at("tercer"), un: V.at("un", 1, "grado"),
};

/** fire 1 → 0 while we are high above (so we come down to the ashes). */
const fireAmt = (t: number) => 1 - smooth(seg(t, T.calif - 0.2, T.entre - 0.3));
const altitude = (t: number) => keys(t, [[T.thomas - 0.25, 0], [T.calif + 0.2, 1], [T.entre - 0.35, 1], [T.entre + 0.9, 0]]);

/** A charred trunk with glowing cracks (after the fire). */
const charred = (g: G, x: number, y: number, h: number, t: number, seed: number) => {
  const w = h * 0.07;
  g.fillStyle = "#16100E"; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * 0.4, y - h); g.lineTo(x + w * 0.4, y - h); g.lineTo(x + w, y); g.closePath(); g.fill();
  for (let k = 0; k < 3; k++) { const by = y - h * (0.4 + k * 0.17), dir = rnd(seed * 3 + k) > 0.5 ? 1 : -1; g.strokeStyle = "#16100E"; g.lineWidth = w * 0.4; g.beginPath(); g.moveTo(x, by); g.lineTo(x + dir * h * 0.18, by - h * 0.12); g.stroke(); }
  const pulse = 0.5 + 0.5 * Math.sin(t * 3 + seed);
  for (let k = 0; k < 3; k++) glow(g, x + (rnd(seed + k) - 0.5) * w, y - h * (0.1 + rnd(seed * 5 + k) * 0.5), 60, RGB.ember, 0.5 * pulse);
};

const ground = (g: G, t: number, fire: number) => {
  const ash = 1 - fire;
  // sky: fire-red night → smoky violet dawn
  vgrad(g, -1500, 1500, [
    `rgb(${mix(30, 22, ash)},${mix(8, 20, ash)},${mix(14, 48, ash)})`,
    `rgb(${mix(120, 70, ash)},${mix(28, 46, ash)},${mix(22, 92, ash)})`,
    `rgb(${mix(235, 214, ash)},${mix(110, 120, ash)},${mix(40, 96, ash)})`,
  ]);
  stars(g, t, 70, -500, -1500, 2100, 1000, "sk");
  wash(g, 540, 1150, 1400, RGB.fire, 0.4 * fire + 0.12 * ash);
  smoke(g, t, 10, -600, -500, 2300, 1400, fire > 0.5 ? "80,34,26" : "92,84,104", 0.3, "s1");
  // far ridge with a glowing line of fire
  const ridge = (x: number) => 1130 - 70 * Math.sin(x / 260) - 40 * Math.sin(x / 97);
  g.beginPath(); g.moveTo(-900, 1180); for (let x = -900; x <= 2000; x += 50) g.lineTo(x, ridge(x)); g.lineTo(2000, 2600); g.lineTo(-900, 2600); g.closePath();
  g.fillStyle = `rgb(${mix(40, 34, ash)},${mix(14, 30, ash)},${mix(12, 40, ash)})`; g.fill();
  for (let x = -900; x <= 2000; x += 70) flame(g, x + rnd(`rf${x}`) * 40, ridge(x) + 6, 90 + rnd(`rh${x}`) * 90, 70, t, x, 0.9 * fire);
  // back trees: some burning, some already black
  for (let i = 0; i < 18; i++) {
    const x = -800 + i * 160 + rnd(`a${i}`) * 60, h = 320 + rnd(`ah${i}`) * 160;
    if (fire > 0.05) pine(g, x, 1230, h, t, i, { burn: fire * (rnd(`ab${i}`) > 0.35 ? 1 : 0.6), green: "#3B2A20", dark: "#22140E" });
    if (ash > 0.05) { g.save(); g.globalAlpha = ash; charred(g, x, 1230, h * 0.9, t, i); g.restore(); }
  }
  vgrad(g, 1250, 2600, [`rgb(${mix(42, 46, ash)},${mix(18, 38, ash)},${mix(12, 44, ash)})`, "#120D0C"]);
  // ground embers glowing in the ash
  for (let i = 0; i < 26; i++) { const x = -600 + rnd(`ge${i}`) * 2200, y = 1300 + rnd(`gy${i}`) * 700; glow(g, x, y, 50 + rnd(`gs${i}`) * 70, RGB.ember, (0.25 + 0.35 * Math.sin(t * 2 + i)) * (0.4 + 0.6 * fire)); }
  // mid trees
  for (let i = 0; i < 11; i++) {
    const x = -700 + i * 240 + rnd(`b${i}`) * 80, h = 560 + rnd(`bh${i}`) * 220;
    if (fire > 0.05) pine(g, x, 1430, h, t, 40 + i, { burn: fire, green: "#2A1E18", dark: "#120A08" });
    if (ash > 0.05) { g.save(); g.globalAlpha = ash; charred(g, x, 1430, h * 0.95, t, 40 + i); g.restore(); }
  }
  wash(g, 540, 1650, 900, RGB.ember, 0.22 * fire + 0.06);
  embers(g, t, Math.round(50 + 100 * fire), -500, 200, 2100, 1700, "e1", RGB.ember, 80 + 130 * fire);
  if (ash > 0.05) smoke(g, t, 6, -300, 900, 1700, 700, "150,140,160", 0.12 * ash, "s2");
};

/** aerial California: coast, ocean, hills, a spreading fire front. Drawn in its own frame (zoom k). */
const aerial = (g: G, t: number, k: number, a: number) => {
  if (a <= 0.01) return;
  g.save(); g.globalAlpha = a;
  g.translate(540, 980); g.scale(k, k); g.translate(-540, -980);
  vgrad(g, -400, 2400, ["#07142A", "#0B2340", "#0D2D4C"]);
  const coast = (y: number) => 560 - (y - 900) * 0.33 + 26 * Math.sin(y / 70) + 14 * Math.sin(y / 23);
  g.beginPath(); g.moveTo(1500, -400); g.lineTo(1500, 2400); g.lineTo(700, 2400);
  for (let y = 2400; y >= -400; y -= 40) g.lineTo(coast(y), y);
  g.closePath();
  const lg = g.createLinearGradient(400, 0, 1400, 0); lg.addColorStop(0, "#6B5A3E"); lg.addColorStop(0.5, "#4A3C28"); lg.addColorStop(1, "#2E2519"); g.fillStyle = lg; g.fill();
  for (let i = 0; i < 46; i++) { const x = 620 + rnd(`hx${i}`) * 900, y = -300 + rnd(`hy${i}`) * 2600, r = 50 + rnd(`hr${i}`) * 130; const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); gr.addColorStop(0, "rgba(170,150,100,0.28)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.strokeStyle = "rgba(160,220,255,0.5)"; g.lineWidth = 6; g.beginPath(); for (let y = 2400; y >= -400; y -= 40) { y === 2400 ? g.moveTo(coast(y), y) : g.lineTo(coast(y), y); } g.stroke();
  // burned area grows (organic blob) + fire front
  const grow = seg(t, T.thomas, T.calif + 0.7);
  const cx = 880, cy = 1000, R = mix(70, 310, easeInOut(grow));
  const edge = (an: number) => R * (1 + 0.14 * Math.sin(an * 3 + 0.7) + 0.08 * Math.sin(an * 7 + t * 0.6) + 0.05 * Math.sin(an * 13));
  g.beginPath(); for (let i = 0; i <= 90; i++) { const an = (i / 90) * Math.PI * 2; g.lineTo(cx + Math.cos(an) * edge(an) * 1.2, cy + Math.sin(an) * edge(an)); } g.closePath();
  g.fillStyle = "rgba(22,12,10,0.92)"; g.fill();
  g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = "rgba(255,110,40,0.9)"; g.lineWidth = 16; g.filter = "blur(5px)"; g.stroke(); g.filter = "none"; g.lineWidth = 5; g.strokeStyle = "rgba(255,225,150,0.9)"; g.stroke(); g.restore();
  for (let i = 0; i < 24; i++) { const an = (i / 24) * Math.PI * 2; glow(g, cx + Math.cos(an) * edge(an) * 1.2, cy + Math.sin(an) * edge(an), 90, RGB.fire, 0.5 + 0.3 * Math.sin(t * 4 + i)); }
  smoke(g, t, 7, cx - 350, cy - 600, 800, 600, "110,80,70", 0.26, "as");
  g.restore();
};

export const drawBosque = (g: G, t: number) => {
  const fire = fireAmt(t), alt = altitude(t);
  const d = drift(t, 8);
  const fly = easeOut(seg(t, 0, 2.4));
  // after the fly-in the camera never stops: slow push + pan, a push on «patas», climbs, comes down, pushes to the soles
  const cam = {
    x: mix(780, 540, fly) + d.x + keys(t, [[2.4, 0], [T.thomas, 70], [T.entre, 0], [T.tercer, -30]]),
    y: 1300 - alt * 950 + d.y + keys(t, [[T.tercer - 0.3, 0], [T.tercer + 1.0, 250]]),
    z: mix(2.8, 1.0, fly) * (1 - 0.55 * alt) * keys(t, [[2.4, 1], [T.patas - 0.3, 1.08], [T.patas + 0.7, 1.2], [T.thomas - 0.2, 1.05], [T.entre + 0.9, 1], [T.tercer - 0.3, 1.05], [T.tercer + 1.0, 1.55]]),
    r: (1 - fly) * Math.sin(t * 1.4) * 2.5,
  };
  g.save(); camera(g, cam);
  ground(g, t, fire);
  const two = smooth(seg(t, T.entre - 0.2, T.entre + 0.8));
  const flare = smooth(seg(t, T.patas - 0.1, T.patas + 0.3)) * (1 - seg(t, T.patas + 0.9, T.patas + 1.8));
  // the bear, big: sits with the burned soles up
  glow(g, mix(540, 360, two), 1320, 900, RGB.fire, 0.25 * fire);
  bear(g, mix(540, 360, two), 1640, mix(1.3, 0.95, two), t, { pose: "sit", paws: "burn", heal: -0.4 * flare, rimRgb: fire > 0.3 ? RGB.fire : "200,190,220" });
  if (two > 0.01) {
    g.save(); g.globalAlpha = two;
    bear(g, 800, 1660, 0.82, t + 1.3, { pose: "sit", paws: "burn", rimRgb: "200,190,220", head: 0.3 });
    cub(g, 600, 1740, 0.9, t);
    g.save(); g.globalCompositeOperation = "lighter";
    for (const [bx, ang] of [[-250, -0.4], [1350, 0.42]] as [number, number][]) {
      g.save(); g.translate(bx, 1300); g.rotate(ang + Math.sin(t * 0.8 + bx) * 0.07);
      const gr = g.createLinearGradient(0, 0, 0, 1000); gr.addColorStop(0, "rgba(255,248,220,0.4)"); gr.addColorStop(1, "rgba(255,248,220,0)");
      g.fillStyle = gr; g.beginPath(); g.moveTo(-12, 0); g.lineTo(-190, 1000); g.lineTo(190, 1000); g.lineTo(12, 0); g.closePath(); g.fill(); g.restore();
    }
    g.restore();
    g.restore();
  }
  // foreground burning trunks pass by during the fly-in
  if (fly < 1) for (let i = 0; i < 4; i++) pine(g, [100, 1000, -80, 1200][i], 1950, 1400, t, 90 + i, { burn: fire });
  for (let i = 0; i < 5; i++) flame(g, -350 + i * 420 + rnd(`ff${i}`) * 100, 1990, 240 + rnd(`fh${i}`) * 140, 180, t, 200 + i, 0.75 * fire);
  g.restore();

  // the ocean fish of light swims across, in front (screen space)
  const fu = seg(t, T.oceano - 0.4, T.oceano + 1.7);
  if (fu > 0 && fu < 1) {
    const fx = mix(-300, 1380, easeInOut(fu)), fy = 1050 + Math.sin(fu * 6) * 50;
    const a = Math.sin(Math.PI * fu);
    glow(g, fx, fy, 1100, RGB.turq, 0.4 * a);
    for (let i = 0; i < 16; i++) { const bx = fx - 120 - i * 45 + rnd(`bb${i}`) * 30, by = fy + Math.sin(t * 6 + i) * 34 - i * 4; g.strokeStyle = `rgba(190,250,255,${0.6 * a * (1 - i / 16)})`; g.lineWidth = 3; g.beginPath(); g.arc(bx, by, 6 + rnd(`br${i}`) * 12, 0, 7); g.stroke(); }
    g.save(); g.scale(-1, 1); fish(g, -fx, fy, 1.5, t, { light: true, a }); g.restore();
  }
  aerial(g, t, mix(2.6, 1, smooth(seg(t, T.thomas, T.calif + 0.5))) * keys(t, [[T.entre - 0.4, 1], [T.entre + 0.6, 2.8]]), smooth(seg(alt, 0.5, 0.88)));
};
export const P1 = { end: T.un };
