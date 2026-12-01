// YT PREM kit demo: one beat of every device on stand-in "footage" plates. Composition id "YtPremDemo" (1920×1080, 30 fps).
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { C, Grade, Label, LeakFlash, RoundedWindow, ScreenWithCam, SerifNote, SplitTitle, Subtitle, Title, VerticalClip, f } from "./yp";

export const DEMO_DURATION = f(24);

// Stand-in footage: a warm graded plate with slow drifting lights (a hand-held interior / street feel).
const Plate: React.FC<{ hue?: "amber" | "red" | "street" | "night"; seed?: number }> = ({ hue = "amber", seed = 0 }) => {
  const frame = useCurrentFrame();
  const bg = {
    amber: "linear-gradient(160deg, #3B2A1C 0%, #8B6645 45%, #2E2727 100%)",
    red: "linear-gradient(170deg, #320E12 0%, #7A1A16 50%, #1A0606 100%)",
    street: "linear-gradient(180deg, #9FA6A8 0%, #5C6366 45%, #23282A 100%)",
    night: "linear-gradient(180deg, #0B0F14 0%, #1A2230 60%, #05080B 100%)",
  }[hue];
  return (
    <Grade>
      <AbsoluteFill style={{ background: bg }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ position: "absolute", left: 300 + i * 380 + Math.sin((frame + seed * 40 + i * 30) / 50) * 40, top: 260 + (i % 2) * 260, width: 260, height: 260, borderRadius: 130, background: "radial-gradient(circle, rgba(255,210,150,0.35) 0%, rgba(255,210,150,0) 70%)" }} />
        ))}
        {/* subject stand-in */}
        <div style={{ position: "absolute", left: 760 + Math.sin((frame + seed * 13) / 70) * 20, top: 300, width: 400, height: 780, borderRadius: "200px 200px 40px 40px", background: "radial-gradient(60% 40% at 50% 22%, #2C2420 0%, #120E0C 75%)" }} />
      </AbsoluteFill>
    </Grade>
  );
};

const Phone: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg, #2A2320, #0F0C0B)" }}>
    <div style={{ position: "absolute", top: 70, left: 40, right: 40, height: 120, borderRadius: 16, background: "rgba(20,20,20,0.85)", color: "#fff", fontFamily: "-apple-system, sans-serif", fontSize: 30, display: "flex", alignItems: "center", paddingLeft: 30 }}>dm me &apos;event&apos;</div>
  </AbsoluteFill>
);

export const YtPremDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    {/* 0–3 s: cold open, name split around the subject inside the rounded window */}
    <Sequence durationInFrames={f(3)}>
      <RoundedWindow><Plate hue="red" /></RoundedWindow>
      <SplitTitle left={["DANIEL", "IN HONG"]} right={["DALEN"]} />
    </Sequence>

    {/* 3–6 s: place title arriving through leak + flash, bilingual subtitle */}
    <Sequence from={f(3)} durationInFrames={f(3)}>
      <RoundedWindow><Plate hue="street" seed={1} /></RoundedWindow>
      <Title lines={["SHENZHEN"]} place="center" />
      <Subtitle zh="在拍我们做的东西" text="film what we do" />
    </Sequence>

    {/* 6–9 s: hour chapter bottom-left + subtitle */}
    <Sequence from={f(6)} durationInFrames={f(3)}>
      <Plate hue="amber" seed={2} />
      <Title lines={["8AM"]} place="lowerLeft" />
      <Subtitle text="so it's about 8 a.m. right now, I just got back to hong kong" />
    </Sequence>

    {/* 9–12 s: word-by-word build, one word per shot (hard cuts) */}
    <Sequence from={f(9)} durationInFrames={f(1)}>
      <Plate hue="night" seed={3} />
      <Title lines={["BACK"]} place="lowerLeft" />
    </Sequence>
    <Sequence from={f(10)} durationInFrames={f(1)}>
      <Plate hue="amber" seed={4} />
      <Title lines={["BACK", "IN"]} place="lowerLeft" />
    </Sequence>
    <Sequence from={f(11)} durationInFrames={f(1)}>
      <Plate hue="street" seed={5} />
      <Title lines={["BACK", "IN", "HONG KONG"]} place="lowerLeft" />
    </Sequence>

    {/* 12–14.5 s: small context label + speaker-prefixed subtitle */}
    <Sequence from={f(12)} durationInFrames={f(2.5)}>
      <Plate hue="amber" seed={6} />
      <Label text="POST TRAINING LUNCH" />
      <Subtitle speaker="dutch" text="that's so crazy" bottom={150} />
    </Sequence>

    {/* 14.5–17 s: IG story on black, hour outside the clip */}
    <Sequence from={f(14.5)} durationInFrames={f(2.5)}>
      <VerticalClip><Phone /></VerticalClip>
      <Title lines={["9PM"]} place="lowerLeft" />
    </Sequence>

    {/* 17–20 s: screen recording + camera bubble */}
    <Sequence from={f(17)} durationInFrames={f(3)}>
      <ScreenWithCam screen={<AbsoluteFill style={{ background: "#F1F4F3" }} />} cam={<Plate hue="amber" seed={7} />} />
      <Subtitle text="three and a half thousand people replied" />
    </Sequence>

    {/* 20–24 s: red serif variant + spoken outro */}
    <Sequence from={f(20)} durationInFrames={f(4)}>
      <Plate hue="red" seed={8} />
      <SerifNote text="12h later." place="topCenter" />
      <Subtitle text="and I'll see you guys in the next one" />
    </Sequence>

    {/* transitions measured on the references: leak 4 f → flash 4 f → cut */}
    <LeakFlash at={f(3)} />
    <LeakFlash at={f(14.5)} leak={false} />
    <LeakFlash at={f(20)} />
    <AbsoluteFill style={{ pointerEvents: "none", borderColor: C.frame }} />
  </AbsoluteFill>
);
