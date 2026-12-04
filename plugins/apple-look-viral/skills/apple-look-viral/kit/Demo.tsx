// APPLE LOOK VIRAL kit demo: un mini anuncio de marca ficticia ("Nova") que pasa por cada recurso del estilo.
// Composition id "AppleLookViralDemo", 1080×1920 @ 30 fps.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import {
  APPLE, AppleBg, AppleFeature, C, ChipStack, Counter, Cursor, Dust, EndCard, EtherealBg, GlassCard, GlassObject, GradientIcon, HeroStack, ICON,
  LightSweep, NightBg, NodeFlow, Phone, Phrase, Pill, PillRow, PillStack, ProgressRing, Scribble, TapRipple, UI, blurPass, f, prog,
} from "./alv";

export const DEMO_DURATION = f(24);

/** Pantalla de app construida en código para el teléfono. */
const AppScreen: React.FC<{ tapAt: number }> = ({ tapAt }) => {
  const frame = useCurrentFrame();
  const lit = prog(frame, tapAt, 6);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #F4F7FE 0%, #E6EEFD 100%)", padding: "120px 36px 0", fontFamily: UI }}>
      <div style={{ fontSize: 22, color: C.label, fontWeight: 500 }}>Balance</div>
      <div style={{ fontSize: 64, fontWeight: 700, color: C.ink, letterSpacing: "-0.03em" }}>$12,480.00</div>
      <div style={{ marginTop: 30, height: 200, borderRadius: 28, background: "linear-gradient(135deg, #1454E7, #4F76C9)", boxShadow: "0 20px 40px rgba(20,84,231,0.3)" }} />
      {["Markets", "Rewards", "Wallet"].map((t, i) => (
        <div key={t} style={{ marginTop: 22, height: 96, borderRadius: 22, background: i === 1 ? `rgba(20,84,231,${0.08 + lit * 0.9})` : "#FFFFFF", color: i === 1 && lit > 0.5 ? "#FFF" : C.ink, display: "flex", alignItems: "center", padding: "0 30px", fontSize: 32, fontWeight: 600, boxShadow: "0 8px 20px rgba(0,0,0,0.05)" }}>
          {t}
        </div>
      ))}
    </AbsoluteFill>
  );
};

export const AppleLookViralDemo: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* 0–2.4 s GANCHO: frase chica palabra por palabra + logo de vidrio (cat. 01 + 06) */}
      <Sequence durationInFrames={f(2.4)}>
        <EtherealBg />
        <Phrase y={560} end={f(2.4)} words={[{ text: "Why", at: 1 }, { text: "do", at: 4 }, { text: "traders", at: 7 }, { text: "choose", at: 10 }, { text: "Nova?", at: 16, k: "key" }]} />
        <GlassObject at={20} y={1020} size={360}>N</GlassObject>
      </Sequence>

      {/* 2.4–4.4 s PROMESA: frase + objeto '+' de vidrio detrás (cat. 03) */}
      <Sequence from={f(2.4)} durationInFrames={f(2)}>
        <EtherealBg corner="bl" />
        <GlassObject at={0} y={960} size={300} spin={30}>+</GlassObject>
        <Phrase y={1240} end={f(2)} words={[{ text: "Because", at: 2 }, { text: "we", at: 5 }, { text: "give", at: 8, k: "key" }, { text: "them", at: 11, k: "key" }, { text: "more.", at: 14, k: "key" }]} />
      </Sequence>

      {/* 4.4–6.8 s BENEFICIO 1: 'More power' se asienta y el dato se vuelve pills (cat. 01 → 07) */}
      <Sequence from={f(4.4)} durationInFrames={f(2.4)}>
        <EtherealBg />
        <Phrase y={820} settle end={f(2.4)} words={[{ text: "More", at: 0 }, { text: "power", at: 0, k: "key" }]} size={46} />
        <PillRow y={1000} at={18} out={f(2.4)} active={2} items={["1:50", "1:500", "1:1000", "1:200"]} />
        <div style={{ position: "absolute", top: 1120, width: "100%", display: "flex", justifyContent: "center" }}>
          <Pill text="ECN Raw Spread" kind="white" at={34} selected={42} out={f(2.4)} />
        </div>
      </Sequence>

      {/* 6.8–9.2 s BENEFICIO 2: contador con eco + etiqueta (cat. 09) */}
      <Sequence from={f(6.8)} durationInFrames={f(2.4)}>
        <EtherealBg corner="tr" />
        <Phrase y={640} end={f(2.4)} words={[{ text: "More", at: 0 }, { text: "opportunity", at: 3, k: "key" }]} />
        <Counter at={10} from={81} to={100} dur={8} suffix="%" echo label="Deposit Bonus" y={1000} size={170} />
      </Sequence>

      {/* 9.2–12 s BENEFICIO 3: iPhone 3D + tap + zoom a la UI (cat. 08 + 11) */}
      <Sequence from={f(9.2)} durationInFrames={f(2.8)}>
        <AppleBg tone="white" />
        <Phone at={0} y={1000} w={600} zoom={{ at: 50, scale: 1.35, ox: 0.5, oy: 0.55 }}>
          <AppScreen tapAt={38} />
        </Phone>
        <Cursor hand path={[{ at: 18, x: 900, y: 1500 }, { at: 34, x: 560, y: 1060 }]} clickAt={36} />
        <TapRipple at={37} x={560} y={1050} size={170} color="rgba(20,84,231,0.6)" />
        <Phrase y={250} end={50} words={[{ text: "More", at: 4 }, { text: "rewards", at: 7, k: "key" }]} />
      </Sequence>

      {/* 12–14.4 s MECANISMO: diagrama de nodos con cámara que viaja (cat. 10) */}
      <Sequence from={f(12)} durationInFrames={f(2.4)}>
        <EtherealBg corner="bl" />
        <NodeFlow
          nodes={[{ text: "Traders", at: 2, x: 400, y: 760 }, { text: "Loyalty Points", at: 18, x: 560, y: 1060 }, { text: "Rewards", at: 34, x: 430, y: 1360 }]}
          camera={{ from: [-40, 160, 1.0], to: [-40, -60, 1.04], at: 0, len: f(2.4) }}
        />
      </Sequence>

      {/* 14.4–17 s GIRO OSCURO: eyebrow + nombre + pila de pills de vidrio (cat. 04 + 07) */}
      <Sequence from={f(14.4)} durationInFrames={f(1.2)}>
        <NightBg />
        <Dust />
        <HeroStack y={900} color={C.white} keyColor={C.white} end={f(1.2)} lines={[{ text: "We're a", at: 0 }, { text: "Regulated Broker", at: 5, big: true }]} size={26} />
      </Sequence>
      <Sequence from={f(15.6)} durationInFrames={f(1.4)}>
        <NightBg />
        <PillStack y={1050} at={0} stagger={8} items={["Uncertainty", "Extra steps", "zero peace of mind"]} />
      </Sequence>

      {/* 17–19.6 s CONTRASTE: negación en rojo → encoge; promesa en azul con garabato (cat. 01 + 05) */}
      <Sequence from={f(17)} durationInFrames={f(1.2)}>
        <EtherealBg />
        <Phrase y={960} exit="shrink" end={f(1.2)} words={[{ text: "This", at: 0 }, { text: "isn't", at: 0, k: "neg" }, { text: "just", at: 0 }, { text: "another", at: 0 }, { text: "broker.", at: 0 }]} />
      </Sequence>
      <Sequence from={f(18.2)} durationInFrames={f(1.6)}>
        <EtherealBg corner="tl" />
        <Phrase y={960} exit="smear" end={f(1.6)} words={[{ text: "This", at: 1 }, { text: "is", at: 4 }, { text: "the", at: 7 }, { text: "future", at: 10, k: "key" }]} />
        <Scribble at={20} x={560} y={990} w={150} />
      </Sequence>

      {/* 19.8–22 s FEATURE APPLE: ícono degradado + 2 líneas alineadas a la izquierda (cat. 03, r05) */}
      <Sequence from={f(19.8)} durationInFrames={f(2.2)}>
        <AppleBg tone="grey" />
        <AppleFeature at={2} end={f(2.2)} lines={["Track", "everything."]} icon={<GradientIcon d={ICON.search} />} />
        <GlassCard at={20} y={1180} w={520} h={340} dark={false}>
          <div style={{ fontFamily: APPLE, fontSize: 30, color: C.label }}>Win rate</div>
          <ProgressRing at={26} to={74} x={220} y={170} size={190} color={C.accent} track="rgba(20,84,231,0.12)" textColor={C.ink} />
        </GlassCard>
      </Sequence>

      {/* 22–24 s CIERRE: logo sobre color de marca + barrido de luz (cat. 12 + 13) */}
      <Sequence from={f(22)} durationInFrames={f(2)}>
        <EndCard at={0} name="Nova" tagline="Trade with more." bg="#1B26F4" />
      </Sequence>

      {/* Transiciones de la casa sobre los cortes */}
      <LightSweep at={f(2.4)} />
      <LightSweep at={f(22)} len={14} />
      <AbsoluteFill style={{ pointerEvents: "none", backdropFilter: `blur(${blurPass(frame, f(14.4), 5, 24)}px)` }} />
      <AbsoluteFill style={{ pointerEvents: "none", backdropFilter: `blur(${blurPass(frame, f(19.8), 5, 24)}px)` }} />
    </AbsoluteFill>
  );
};
