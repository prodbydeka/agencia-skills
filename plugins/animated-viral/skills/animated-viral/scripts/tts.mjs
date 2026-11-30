#!/usr/bin/env node
// Latin American Spanish voice-over for Animated Viral reels.
//
//   node tts.mjs <script.txt> <out.wav> [--gender female|male] [--voice <elevenlabs_voice_id>] [--rate 180]
//   node tts.mjs --list            # list the ElevenLabs voices in the user's account (with accent labels)
//
// Engine:
//   1. ElevenLabs (best) when ELEVENLABS_API_KEY is set. Model eleven_multilingual_v2. Use a Latin American
//      voice (accent "latin american", "mexican", "colombian", "argentine"…): pass --voice, or set
//      ELEVENLABS_VOICE_FEMALE / ELEVENLABS_VOICE_MALE. Also writes <out>.words.json from the
//      character alignment ([{text,startMs,endMs}], same format as transcribe.mjs).
//   2. macOS `say` with the es_MX voices (free draft): Paulina (female) / "Eddy (Spanish (Mexico))" (male).
//      No word timings: run whisper (minimal-viral scripts/transcribe.mjs --model large-v3-turbo --language es).
//
// The script text should be the final voice text only (no stage directions). Output: 48 kHz mono WAV.

import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
// The key lives in the project's .env.local (ELEVENLABS_API_KEY=...), never in the chat. See references/elevenlabs.md.
for (const f of [".env.local", ".env"]) {
  if (process.env.ELEVENLABS_API_KEY || !existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split(/\r?\n/)) { const m = line.match(/^\s*([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; }
}
const KEY = process.env.ELEVENLABS_API_KEY;

async function list() {
  if (!KEY) { console.error("ELEVENLABS_API_KEY is not set."); process.exit(1); }
  const r = await fetch("https://api.elevenlabs.io/v1/voices", { headers: { "xi-api-key": KEY } });
  const j = await r.json();
  for (const v of j.voices ?? []) {
    const l = v.labels ?? {};
    console.log(`${v.voice_id}  ${v.name}  [${l.gender ?? "?"}, ${l.accent ?? "?"}, ${l.language ?? ""}]`);
  }
  console.log("\nPick a Latin American voice (add one from the ElevenLabs Voice Library if none is listed).");
}

function toWords(al) {
  const chars = al.characters, st = al.character_start_times_seconds, en = al.character_end_times_seconds;
  const words = [];
  let cur = null;
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (/\s/.test(c)) { if (cur) { words.push(cur); cur = null; } continue; }
    if (!cur) cur = { text: "", startMs: Math.round(st[i] * 1000), endMs: 0 };
    cur.text += c;
    cur.endMs = Math.round(en[i] * 1000);
  }
  if (cur) words.push(cur);
  return words;
}

async function eleven(text, out, gender) {
  const voice = opt("--voice") ?? (gender === "male" ? process.env.ELEVENLABS_VOICE_MALE : process.env.ELEVENLABS_VOICE_FEMALE);
  if (!voice) { console.error("Pass --voice <id> (run --list) or set ELEVENLABS_VOICE_FEMALE / ELEVENLABS_VOICE_MALE."); process.exit(1); }
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: opt("--model", "eleven_multilingual_v2"), voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, speed: Number(opt("--speed", "1")), use_speaker_boost: true } }),
  });
  if (!r.ok) {
    const body = await r.text();
    if (r.status === 401) console.error("ElevenLabs 401: the key is wrong or lacks the Text to Speech permission. Fix it in ElevenLabs → Developers → API Keys (references/elevenlabs.md).");
    if (/quota|credits/i.test(body)) console.error("ElevenLabs: not enough credits this month.");
    console.error(`ElevenLabs error ${r.status}: ${body.slice(0, 300)}`); process.exit(1);
  }
  const j = await r.json();
  const tmp = mkdtempSync(path.join(tmpdir(), "av-tts-"));
  const mp3 = path.join(tmp, "v.mp3");
  writeFileSync(mp3, Buffer.from(j.audio_base64, "base64"));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", mp3, "-ar", "48000", "-ac", "1", out]);
  rmSync(tmp, { recursive: true, force: true });
  if (j.alignment) writeFileSync(out.replace(/\.wav$/, "") + ".words.json", JSON.stringify(toWords(j.alignment), null, 2));
  const cost = opt("--model", "eleven_multilingual_v2").includes("flash") || opt("--model", "").includes("turbo") ? Math.ceil(text.length / 2) : text.length;
  console.log(`ElevenLabs voice ${voice} → ${out} · ~${cost} credits used (${text.length} characters)`);
}

function macSay(text, out, gender) {
  const voice = gender === "male" ? "Eddy (Spanish (Mexico))" : "Paulina";
  const rate = opt("--rate", "180");
  const tmp = mkdtempSync(path.join(tmpdir(), "av-say-"));
  const txt = path.join(tmp, "t.txt"), aiff = path.join(tmp, "v.aiff");
  writeFileSync(txt, text);
  execFileSync("say", ["-v", voice, "-r", rate, "-f", txt, "-o", aiff]);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", aiff, "-ar", "48000", "-ac", "1", out]);
  rmSync(tmp, { recursive: true, force: true });
  console.log(`DRAFT voice (macOS ${voice}, es_MX) → ${out}. For the final reel use ElevenLabs with a Latin American voice.`);
}

if (args.includes("--list")) await list();
else {
  const [inFile, out] = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
  if (!inFile || !out || !existsSync(inFile)) { console.error("Usage: node tts.mjs <script.txt> <out.wav> [--gender female|male] [--voice id] [--rate 180]"); process.exit(1); }
  const text = readFileSync(inFile, "utf8").trim();
  const gender = opt("--gender", "female");
  if (KEY) await eleven(text, out, gender);
  else if (process.platform === "darwin") macSay(text, out, gender);
  else { console.error("No ELEVENLABS_API_KEY and not on macOS: no voice engine available."); process.exit(1); }
}
