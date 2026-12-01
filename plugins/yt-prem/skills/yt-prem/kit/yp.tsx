// YT PREM building blocks (see .claude/skills/yt-prem/SKILL.md). Canvas 1920×1080 @ 30 fps.
// Learned from 29 long-form vlogs by Daniel Dalen (SKILL CREATOR project daniel-dalen).
// Fonts: Anton (free stand-in for the ultra-condensed heavy title face) + Montserrat Medium (subtitles)
// + Noto Sans SC (Chinese titles/subtitles) + Noto Serif (red serif variant).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { loadFont as loadAnton } from "@remotion/google-fonts/Anton";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadNotoSansSC } from "@remotion/google-fonts/NotoSansSC";
import { loadFont as loadNotoSerif } from "@remotion/google-fonts/NotoSerif";

const anton = loadAnton("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] });
const montserrat = loadMontserrat("normal", { weights: ["500"], subsets: ["latin", "latin-ext"] });
const notoSC = loadNotoSansSC("normal", { weights: ["500", "900"] });
const notoSerif = loadNotoSerif("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] });

export const TITLE = `${anton.fontFamily}, "Bebas Neue", "Impact", sans-serif`;
export const SUB = `${montserrat.fontFamily}, "Proxima Nova", "Helvetica Neue", sans-serif`;
export const CJK = `${notoSC.fontFamily}, "PingFang SC", sans-serif`;
export const SERIF = `${notoSerif.fontFamily}, "Times New Roman", serif`;

/* ---------- Tokens (measured on the references, 1920×1080) ---------- */
export const C = {
  yellow: "#F8CD0A", // every big title (hours, days, places, name)
  red: "#E50007", // red variant only (never mixed with yellow in one video)
  white: "#FFFFFF",
  box: "rgba(0,0,0,0.5)", // subtitle box
  frame: "#040609", // rounded window / pillar background
  leakA: "#EB8D6C",
  leakB: "#EED6B6",
};
export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const f = (s: number) => Math.round(s * FPS);

// Anton's cap height measured in a render: ~0.868 em, so font-size = cap height / 0.868.
const CAP = 0.868;
export const TITLE_CAP = { small: 84, normal: 188, big: 226 } as const;
export const capToSize = (cap: number) => Math.round(cap / CAP);

/* ---------- Subtitles (01) ---------- */
// One spoken sentence, lowercase, verbatim, hard in/out on the speech. Bilingual: Chinese box above, English below.
export const Subtitle: React.FC<{ text: string; zh?: string; speaker?: string; bottom?: number }> = ({ text, zh, speaker, bottom = 82 }) => {
  const line = (t: string, font: string, key: string) => (
    <div key={key} style={{ background: C.box, borderRadius: 6, padding: "4px 14px 6px", fontFamily: font, fontWeight: 500, fontSize: 30, lineHeight: "34px", color: C.white, whiteSpace: "nowrap" }}>
      {t}
    </div>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: bottom }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        {zh ? line(zh, CJK, "zh") : null}
        {line(speaker ? `${speaker}: ${text}` : text, SUB, "en")}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Yellow titles (07, 08, 10) ---------- */
export type Place = "center" | "lowerLeft" | "topLeft" | "topCenter";
const placeStyle = (place: Place): React.CSSProperties => {
  switch (place) {
    case "lowerLeft": // block bottom at ~91% of the height, x ≈ 5–8%
      return { left: 0.06 * W, bottom: 0.08 * H, alignItems: "flex-start" };
    case "topLeft": // block in 11–28% of the height
      return { left: 0.06 * W, top: 0.105 * H, alignItems: "flex-start" };
    case "topCenter":
      return { left: 0, right: 0, top: 0.105 * H, alignItems: "center" };
    default: // centred block in 41–58%
      return { left: 0, right: 0, top: 0, bottom: 0, justifyContent: "center", alignItems: "center" };
  }
};

// Hard in, hard out: titles never fade, blur, scale or bounce (measured at 30 fps). The edge is only slightly soft.
export const Title: React.FC<{
  lines: string[];
  place?: Place;
  size?: keyof typeof TITLE_CAP;
  color?: string;
  cjk?: boolean;
}> = ({ lines, place = "center", size = "normal", color = C.yellow, cjk }) => {
  const cap = TITLE_CAP[size];
  const fontSize = cjk ? Math.round(cap * 1.05) : capToSize(cap);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", display: "flex", flexDirection: "column", ...placeStyle(place) }}>
        {lines.map((l, i) => (
          <div key={i} style={{ fontFamily: cjk ? CJK : TITLE, fontWeight: cjk ? 900 : 400, fontSize, lineHeight: `${Math.round(cap * 1.07)}px`, color, textTransform: "uppercase", letterSpacing: cjk ? "0.04em" : "-0.005em", filter: "blur(0.6px)", whiteSpace: "nowrap" }}>
            {l}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// "DANIEL" left and "DALEN" right with the subject in the gap (07). Optional second line under the left word.
export const SplitTitle: React.FC<{ left: string[]; right: string[]; size?: keyof typeof TITLE_CAP; color?: string; cjk?: boolean }> = ({ left, right, size = "normal", color = C.yellow, cjk }) => {
  const cap = TITLE_CAP[size];
  const style: React.CSSProperties = { fontFamily: cjk ? CJK : TITLE, fontWeight: cjk ? 900 : 400, fontSize: cjk ? Math.round(cap * 1.05) : capToSize(cap), lineHeight: `${Math.round(cap * 1.07)}px`, color, textTransform: "uppercase", filter: "blur(0.6px)", whiteSpace: "nowrap" };
  const col = (ws: string[], side: "left" | "right") => (
    <div style={{ position: "absolute", top: 0.42 * H, [side]: 0.05 * W, display: "flex", flexDirection: "column", alignItems: side === "left" ? "flex-start" : "flex-end" }}>
      {ws.map((w, i) => (
        <div key={i} style={style}>{w}</div>
      ))}
    </div>
  );
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {col(left, "left")}
      {col(right, "right")}
    </AbsoluteFill>
  );
};

// Small context label bottom-left (08/10 small): "POST TRAINING LUNCH", "ONE WEEK LATER", "TOKYO JAPAN".
export const Label: React.FC<{ text: string; place?: "lowerLeft" | "topLeft" }> = ({ text, place = "lowerLeft" }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 0.055 * W, ...(place === "lowerLeft" ? { bottom: 0.055 * H } : { top: 0.1 * H }), fontFamily: TITLE, fontSize: capToSize(TITLE_CAP.small), lineHeight: `${TITLE_CAP.small}px`, color: C.yellow, textTransform: "uppercase", letterSpacing: "0.01em", filter: "blur(0.4px)" }}>
      {text}
    </div>
  </AbsoluteFill>
);

/* ---------- Red variant (18) ---------- */
export const SerifNote: React.FC<{ text: string; size?: number; place?: Place }> = ({ text, size = 96, place = "center" }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", display: "flex", flexDirection: "column", ...placeStyle(place), fontFamily: SERIF, fontSize: size, color: C.red }}>{text}</div>
  </AbsoluteFill>
);

/* ---------- Rounded window (15) ---------- */
// The shot sits inside a black frame: ~28 px top, ~24 px bottom, ~42 px sides, corner radius ~45 px, slightly soft edge.
export const RoundedWindow: React.FC<{ children: React.ReactNode; ratio?: "16:9" | "4:3" }> = ({ children, ratio = "16:9" }) => {
  const inner: React.CSSProperties =
    ratio === "4:3"
      ? { left: (W - 1360) / 2, width: 1360, top: 28, height: H - 52, borderRadius: 40 }
      : { left: 42, right: 42, top: 28, bottom: 24, borderRadius: 45 };
  return (
    <AbsoluteFill style={{ background: C.frame }}>
      <div style={{ position: "absolute", overflow: "hidden", boxShadow: "0 0 3px 2px rgba(4,6,9,0.9) inset", ...inner }}>
        <AbsoluteFill>{children}</AbsoluteFill>
        <AbsoluteFill style={{ borderRadius: "inherit", boxShadow: "inset 0 0 6px 3px rgba(4,6,9,0.85)" }} />
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Vertical story / phone clip on black (16) ---------- */
export const VerticalClip: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <div style={{ position: "absolute", left: (W - 608) / 2, top: 0, width: 608, height: H, overflow: "hidden" }}>{children}</div>
  </AbsoluteFill>
);

/* ---------- Screen recording + camera bubble (17) ---------- */
export const ScreenWithCam: React.FC<{ screen: React.ReactNode; cam: React.ReactNode; camSide?: "left" | "right" }> = ({ screen, cam, camSide = "left" }) => (
  <AbsoluteFill style={{ background: C.frame }}>
    <div style={{ position: "absolute", left: (W - 1560) / 2, top: 60, width: 1560, height: 878, overflow: "hidden", borderRadius: 8 }}>{screen}</div>
    <div style={{ position: "absolute", [camSide]: 90, bottom: 70, width: 420, height: 236, overflow: "hidden" }}>{cam}</div>
  </AbsoluteFill>
);

/* ---------- Transitions (11) ---------- */
// Measured: warm light leak 4 f → white flash 4 f → hard cut to the next shot with its title already on.
// Put <LeakFlash at={cutFrame} /> on top of both shots; `leak={false}` gives the flash-only version.
export const LeakFlash: React.FC<{ at: number; leak?: boolean }> = ({ at, leak = true }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  const leakOp = leak ? interpolate(t, [-8, -4, -2], [0, 0.75, 0.9], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const flashOp = interpolate(t, [-4, -3, 0, 1], [0, 0.92, 0.85, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (t < -9 || t > 2) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ opacity: leakOp * (t < -3 ? 1 : 0.4), background: `radial-gradient(120% 90% at 85% 30%, ${C.leakB} 0%, ${C.leakA} 45%, rgba(106,44,31,0) 85%)`, mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ opacity: flashOp, background: "#F4F2F8" }} />
    </AbsoluteFill>
  );
};

/* ---------- Look (12) ---------- */
// Warm, dark, crushed blacks, light vignette. Wrap footage in <Grade>.
export const Grade: React.FC<{ children: React.ReactNode; strength?: number }> = ({ children, strength = 1 }) => (
  <AbsoluteFill>
    <AbsoluteFill style={{ filter: `contrast(${1 + 0.1 * strength}) saturate(${1 - 0.05 * strength}) sepia(${0.12 * strength}) brightness(${1 - 0.06 * strength})` }}>{children}</AbsoluteFill>
    <AbsoluteFill style={{ background: "radial-gradient(75% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)", pointerEvents: "none" }} />
  </AbsoluteFill>
);
