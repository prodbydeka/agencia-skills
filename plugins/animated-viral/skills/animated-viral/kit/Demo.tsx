// 14 s demo of the ANIMATED VIRAL kit: one illustrated world, camera moves inside it, every named thing appears on its word.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import {
  C, Camera, Caption, CalendarCard, ColorWash, Crowd, DocumentPage, EndCard, Figure, Finish, GradientBg, Hills, Label, LightBeams,
  LightBurst, NightSky, NumberBadge, Particles, Projectile, RouteLine, Stamp, Crosshair, f,
} from "./av";

export const DEMO_DURATION = f(14);

const World: React.FC = () => (
  <AbsoluteFill>
    <GradientBg stops={C.sunset} />
    <LightBeams x={760} y={-200} angle={22} opacity={0.12} />
    <Hills y={1350} />
    <Crowd y={1560} rows={3} color="#140E18" />
    <Figure x={540} y={1450} scale={1.1} robe="#F4F1EA" hat="zucchetto" armR={120} />
    <Particles n={30} />
  </AbsoluteFill>
);

export const AnimatedViralDemo: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* 0–6 s: hook in one world, camera pushes in */}
      <Sequence durationInFrames={f(6)}>
        <Camera keys={[{ at: 0, scale: 1, y: 1000 }, { at: f(6), scale: 1.25, y: 1150 }]}>
          <World />
          <Crosshair at={f(2.2)} out={f(4.2)} x={540} y={1120} />
          <Projectile at={f(3.6)} len={8} from={[-80, 1300]} to={[520, 1160]} />
        </Camera>
        <ColorWash at={f(3.9)} out={f(4.9)} />
        <Caption words={[{ text: "¿Sabías", at: 4 }, { text: "que", at: 14 }, { text: "un", at: 20 }, { text: "disparo", at: 28, box: true }]} out={f(2)} />
        <Caption words={[{ text: "cambió", at: f(2) }, { text: "la", at: f(2.3) }, { text: "historia", at: f(2.6) }, { text: "en", at: f(3.1) }, { text: "1981?", at: f(3.4), box: true }]} out={f(6)} />
        <NumberBadge at={f(3.4)} out={f(6)} to={1981} from={1900} count={18} unit="año" year y={760} size={110} />
      </Sequence>
      {/* 6–10 s: document proof + route + stamp */}
      <Sequence from={f(6)} durationInFrames={f(4)}>
        <NightSky />
        <DocumentPage at={0} lines={["En aquel día", "la noticia llegó a", "todas las ciudades", "del mundo entero."]} hiLine={2} hiAt={20} cite="Crónica, 1981" y={1050} />
        <Stamp at={f(2.4)} text="¿FALSO?" x={720} y={1350} />
        <Caption words={[{ text: "Lo", at: 2 }, { text: "dijo", at: 8 }, { text: "la", at: 14 }, { text: "prensa:", at: 20, box: true }]} out={f(4)} />
      </Sequence>
      <Sequence from={f(10)} durationInFrames={f(4)}>
        <NightSky />
        <RouteLine at={4} len={40} pts={[{ x: 220, y: 1400, label: "Roma" }, { x: 520, y: 1100, label: "Fátima" }, { x: 840, y: 1300, label: "Cracovia" }]} />
        <CalendarCard at={f(1.2)} month="MAYO" day={13} x={760} y={800} w={300} flipAt={f(2.2)} next={{ month: "MAYO", day: 13, year: "1982" }} />
        <Label at={f(1.6)} text="Roma, 1981" x={260} y={1480} />
        <LightBurst at={f(2.6)} x={540} y={1100} />
        <Caption words={[{ text: "Un", at: 2 }, { text: "año", at: 8 }, { text: "después,", at: 14, box: true }]} out={f(2.6)} />
        <EndCard at={f(2.6)} name="Tu Marca" initials="TM" followAt={f(3.4)} />
      </Sequence>
      <Finish />
      {frame < 0 ? null : null}
    </AbsoluteFill>
  );
};
