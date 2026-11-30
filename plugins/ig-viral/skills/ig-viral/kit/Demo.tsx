// IG VIRAL kit demo: one beat of every device, on stand-in backgrounds. Composition id "IgViralDemo".
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { BlueBg, C, Card, CardLine, CommentBar, Counter, CreamBg, DarkBg, Diamond, IconTile, Karaoke, ProgressRing, RedCircle, SANS, SERIF, SplitPanel, Strike, WordByWord, blurCut, f } from "./iv";

export const DEMO_DURATION = f(17);

const Footage: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <DarkBg />
      {/* stand-in for the speaker */}
      <div style={{ position: "absolute", left: 340, top: 380, width: 400, height: 1200, borderRadius: "200px 200px 60px 60px", background: "radial-gradient(60% 40% at 50% 20%, #2A3448 0%, #121826 70%)", opacity: 0.9, transform: `scale(${1 + frame * 0.0004})` }} />
    </AbsoluteFill>
  );
};

export const IgViralDemo: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* 0–3 s: money counter + karaoke */}
      <Sequence durationInFrames={f(3)}>
        <Footage />
        <Counter at={3} from={88011} to={282000} dur={50} y={1250} />
        <Karaoke start={56} end={f(3)} y={1170} size={30} words={[{ text: "Is", at: 58 }, { text: "how", at: 62 }, { text: "much", at: 66 }, { text: "Editors", at: 71, s: "i" }, { text: "have", at: 77 }, { text: "generated", at: 81, s: "b" }]} />
      </Sequence>

      {/* 3–5.2 s: karaoke + icon row */}
      <Sequence from={f(3)} durationInFrames={f(2.2)}>
        <Footage />
        <Karaoke end={f(2.2)} br={4} y={1120} words={[{ text: "They", at: 0 }, { text: "all", at: 5 }, { text: "cost", at: 9, s: "b" }, { text: "less,", at: 15 }, { text: "took", at: 24 }, { text: "less", at: 29, s: "b" }, { text: "time", at: 34 }, { text: "and", at: 40 }, { text: "better", at: 44, s: "i" }]} />
        <AbsoluteFill style={{ alignItems: "center" }}>
          <div style={{ position: "absolute", top: 1235, display: "flex", gap: 18 }}>
            <IconTile at={10}>$</IconTile>
            <IconTile at={30}>⧗</IconTile>
            <IconTile at={45}>↗</IconTile>
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* 5.2–7.6 s: split panel */}
      <Sequence from={f(5.2)} durationInFrames={f(2.4)}>
        <SplitPanel at={0} out={f(2.4)} footage={<Footage />}>
          <div style={{ position: "absolute", top: 220, width: 1080, textAlign: "center" }}>
            <div style={{ display: "inline-block", width: 420, height: 250, borderRadius: 24, background: "#fff", boxShadow: "0 24px 60px rgba(0,0,0,0.3)", transform: "rotate(-4deg)" }} />
          </div>
          <div style={{ position: "absolute", top: 560, width: 1080, textAlign: "center", color: C.white }}>
            <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 72, letterSpacing: "-0.03em" }}>458 </span>
            <span style={{ fontFamily: SANS, fontWeight: 500, fontSize: 30 }}>animations </span>
            <span style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 46 }}>studied</span>
          </div>
        </SplitPanel>
        <Karaoke start={20} end={f(2.4)} y={1420} words={[{ text: "It", at: 20 }, { text: "pulls", at: 24, s: "b" }, { text: "out", at: 30 }, { text: "a", at: 33 }, { text: "total", at: 36 }]} />
      </Sequence>

      {/* 7.6–10 s: word by word on blue */}
      <Sequence from={f(7.6)} durationInFrames={f(2.4)}>
        <BlueBg />
        <WordByWord words={[{ text: "So does", at: 0 }, { text: "that", at: 10 }, { text: "editing", at: 18 }, { text: "is", at: 28 }, { text: "officially", at: 34 }, { text: "dead?", at: 48, s: "i" }]} />
      </Sequence>

      {/* 10–12.6 s: cream deadline card + red circle + price strike */}
      <Sequence from={f(10)} durationInFrames={f(2.6)}>
        <CreamBg />
        <CardLine y={820} color={C.ink} italicColor={C.blueCream} words={[{ text: "You've got" }, { text: "20 days left", s: "b" }]} />
        <CardLine y={905} color={C.ink} italicColor={C.blueCream} size={30} words={[{ text: "before the community closes down" }, { text: "forever", s: "i" }]} />
        <RedCircle at={14} cx={655} cy={818} w={330} h={70} />
        <div style={{ position: "absolute", top: 1080, width: 1080, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 64, color: "#9CA3AF" }}>$1,200</div>
        <Strike at={40} x={432} y={1122} w={220} />
      </Sequence>

      {/* 12.6–14.6 s: chapter diamond + progress ring (with blur cut in) */}
      <Sequence from={f(12.6)} durationInFrames={f(2)}>
        <AbsoluteFill style={{ filter: `blur(${blurCut(frame - f(12.6), 0)}px)` }}>
          <Footage />
        </AbsoluteFill>
        <Diamond at={4} n={1} eyebrow="Principle 1" title="Impress with the edit" sub="still beats every marketing trick" ghost="Impress" y={1250} />
        <ProgressRing ats={[22, 36]} steps={[12, 92]} y={900} />
      </Sequence>

      {/* 14.6–17 s: CTA */}
      <Sequence from={f(14.6)} durationInFrames={f(2.4)}>
        <Footage />
        <Karaoke end={f(2.4)} y={1180} words={[{ text: "Comment", at: 0, s: "b" }, { text: "down", at: 6 }, { text: "the", at: 10 }, { text: "word", at: 13 }, { text: "Premium", at: 18, s: "i" }]} />
        <CommentBar at={4} typeAt={22} text="premium" y={1310} />
        <Card at={2} out={f(2.4)} y={1500} width={520} dark pad={18}>
          <div style={{ fontSize: 22, opacity: 0.8 }}>Ultimate Editors 2.0</div>
          <div style={{ fontSize: 44, fontWeight: 700, color: C.green }}>$299</div>
        </Card>
      </Sequence>
    </AbsoluteFill>
  );
};
