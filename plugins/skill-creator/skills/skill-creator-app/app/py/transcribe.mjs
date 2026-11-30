#!/usr/bin/env node
// Transcribe an mp4 (or any media file) with whisper.cpp and write
// word-level timestamps as JSON: [{ text, startMs, endMs }, ...]
//
// Usage:
//   node scripts/transcribe.mjs <input.mp4> [output.json] [--model base.en]
//   Spanish/other languages: --model large-v3-turbo --language es
//
// Default output: same folder/name as the input with a .json extension.

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

// SKILL CREATOR copy: the worker (sc.py) finds whisper.cpp and passes WHISPER_DIR and SC_FFMPEG.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const WHISPER_DIR = process.env.WHISPER_DIR ?? path.join(ROOT, "bin", "whisper.cpp");
const FFMPEG = process.env.SC_FFMPEG ?? "ffmpeg";
const WHISPER_CLI = path.join(WHISPER_DIR, "build", "bin", "whisper-cli");

function parseArgs(argv) {
  const positional = [];
  let model = "base.en";
  let language;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--model") model = argv[++i];
    else if (argv[i] === "--language") language = argv[++i];
    else if (argv[i] === "-h" || argv[i] === "--help") {
      console.log("Usage: node scripts/transcribe.mjs <input.mp4> [output.json] [--model base.en] [--language es]");
      process.exit(0);
    } else positional.push(argv[i]);
  }
  return { input: positional[0], output: positional[1], model, language: language ?? (model.endsWith(".en") ? "en" : "auto") };
}

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`${path.basename(cmd)} exited with ${code}\n${stderr.slice(-2000)}`)),
    );
  });
}

async function main() {
  const { input, output, model, language } = parseArgs(process.argv.slice(2));
  if (!input) {
    console.error("Usage: node scripts/transcribe.mjs <input.mp4> [output.json] [--model base.en] [--language es]");
    process.exit(1);
  }
  const inputPath = path.resolve(input);
  if (!existsSync(inputPath)) throw new Error(`Input not found: ${inputPath}`);
  if (!existsSync(WHISPER_CLI)) throw new Error(`whisper-cli not found at ${WHISPER_CLI}. Build whisper.cpp first.`);
  const modelPath = path.join(WHISPER_DIR, "models", `ggml-${model}.bin`);
  if (!existsSync(modelPath)) throw new Error(`Model not found: ${modelPath}`);

  const outputPath = path.resolve(
    output ?? path.join(path.dirname(inputPath), `${path.parse(inputPath).name}.json`),
  );

  const work = mkdtempSync(path.join(tmpdir(), "transcribe-"));
  try {
    // 1. Extract 16 kHz mono 16-bit PCM WAV (what whisper.cpp expects).
    const wav = path.join(work, "audio.wav");
    await run(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", "-i", inputPath, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav]);

    // 2. Run whisper.cpp with one word per segment (-ml 1 -sow) and JSON output.
    const base = path.join(work, "result");
    await run(WHISPER_CLI, ["-m", modelPath, "-f", wav, "-ml", "1", "-sow", "-oj", "-of", base, "-np", "-l", language]);

    // 3. Convert whisper's segments to { text, startMs, endMs }.
    const raw = JSON.parse(readFileSync(`${base}.json`, "utf8"));
    const words = (raw.transcription ?? [])
      .map((seg) => ({
        text: seg.text.trim(),
        startMs: seg.offsets.from,
        endMs: seg.offsets.to,
      }))
      .filter((w) => w.text.length > 0 && !/^\[.*\]$/.test(w.text)); // drop empty / [BLANK_AUDIO]-style markers

    writeFileSync(outputPath, JSON.stringify(words, null, 2) + "\n");
    console.log(`Wrote ${words.length} words to ${path.relative(process.cwd(), outputPath) || outputPath}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
