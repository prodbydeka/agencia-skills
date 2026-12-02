#!/usr/bin/env python3
"""Transcripts + pacing for an installed skill's reference videos (input for its script structure).

Usage: python3 -P skillrefs.py <skill_slug> <videos_dir> [--language auto]
Writes .claude/skills/<slug>/references/transcripts/NN.json/.txt and references/pacing.json
(same fields as SKILL CREATOR's pacing.json), so SCRIPT CREATOR can use a skill that was built by hand.
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sc  # noqa: E402

ROOT = sc.APP_DIR.parent


def main():
    slug, vdir = sys.argv[1], Path(sys.argv[2]).resolve()
    lang = sys.argv[sys.argv.index("--language") + 1] if "--language" in sys.argv else "auto"
    out = ROOT / ".claude" / "skills" / slug / "references"
    tdir = out / "transcripts"
    tdir.mkdir(parents=True, exist_ok=True)
    wdir, model = sc.whisper_dir(), None
    model = sc.whisper_model(wdir)
    env = {**os.environ, "WHISPER_DIR": str(wdir), "SC_FFMPEG": sc.FFMPEG}
    vids = sorted([p for p in vdir.iterdir() if p.suffix.lower() in (".mp4", ".mov")],
                  key=lambda p: int(re.findall(r"\d+", p.stem)[0]) if re.findall(r"\d+", p.stem) else 999)
    rows = []
    for v in vids:
        n = int(re.findall(r"\d+", v.stem)[0]) if re.findall(r"\d+", v.stem) else len(rows) + 1
        wj = tdir / f"r{n:02d}.json"
        if not wj.exists():
            sc.log(f"r{n:02d} {v.name}: transcribiendo…")
            r = subprocess.run([sc.NODE, str(sc.APP_DIR / "py" / "transcribe.mjs"), str(v), str(wj), "--model", model,
                                "--language", lang], capture_output=True, text=True, env=env)
            if r.returncode != 0:
                sc.log(f"  ✗ {r.stderr.strip()[-300:]}")
                continue
        words = sc.load(wj, []) or []
        text = " ".join(w["text"].strip() for w in words)
        (tdir / f"r{n:02d}.txt").write_text(text + "\n")
        dur = sc.duration(v)
        cuts = sc.scene_cuts(v)
        changes = sc.visual_changes(v)
        speech = [w for w in words if w["endMs"] > w["startMs"]]
        talk = (speech[-1]["endMs"] - speech[0]["startMs"]) / 1000 if speech else 0
        shots = [b - a for a, b in zip([0.0] + cuts, cuts + [dur]) if b - a > 0.05]
        rows.append({"n": n, "file": str(v.relative_to(ROOT)), "duration": round(dur, 1), "words": len(words),
                     "wpm": round(len(words) / talk * 60) if talk else 0,
                     "cutsPerMin": round(len(cuts) / dur * 60, 1) if dur else 0,
                     "visualChangesPerMin": round(len(changes) / dur * 60, 1) if dur else 0,
                     "avgShot": round(sum(shots) / len(shots), 2) if shots else dur,
                     "hook3s": " ".join(w["text"].strip() for w in words if w["startMs"] < 3000)})
        sc.log(f"r{n:02d}: {dur:.0f}s · {len(words)} palabras · {rows[-1]['wpm']} ppm · {rows[-1]['visualChangesPerMin']} cambios/min")
    avg = lambda k: round(sum(r[k] for r in rows) / len(rows), 1) if rows else 0
    sc.save(out / "pacing.json", {"videos": rows, "summary": {k: avg(k) for k in ("duration", "words", "wpm", "cutsPerMin", "visualChangesPerMin", "avgShot")}})
    sc.log(f"✓ {len(rows)} videos → {out.relative_to(ROOT)}/pacing.json")


if __name__ == "__main__":
    main()
