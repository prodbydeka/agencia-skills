#!/usr/bin/env python3
"""SKILL CREATOR · EDITOR worker. Mechanical steps of an edit (Claude does the scene plan and the build).

Usage:  python3 -P editor.py <step> <edit_dir>
Steps:
  prepare     raw/* -> H.264 30 fps copies (or audio) in public/edits/<id>/   -> sources.json, thumbs/src-N.jpg
  transcribe  whisper word timestamps for every source                        -> transcript.json, transcript.txt
  cut         remove silences longer than the style's cutGaps (or keep as is) -> public/edits/<id>/cut-N.mp4, cut.json
  refs        plan.json -> a frame per scene + 3 s reference excerpts         -> scenes/<id>.jpg, refs/<id>.mp4
  preview     half-size render of the composition in build.json               -> previews/vN.mp4, previews/vN_sheet.jpg
  export      full render of the approved version                             -> EXPORTS/<title>.mp4, export.json

Each step writes <step>.done in the edit folder when it finishes (refs: refs.done). Errors exit non-zero
and the message is the last line of logs/<step>.log.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))  # -P drops the script folder; sc.py is ours
import sc  # noqa: E402

FFMPEG, NODE, log, load, save = sc.FFMPEG, sc.NODE, sc.log, sc.load, sc.save
APP_DIR = sc.APP_DIR
ROOT = APP_DIR.parent
VIDEO_EXT = {".mp4", ".mov", ".m4v", ".mkv", ".avi", ".webm", ".mts", ".mxf"}
AUDIO_EXT = {".wav", ".mp3", ".m4a", ".aac", ".flac", ".aiff", ".aif", ".ogg"}


def edit_of(edir):
    e = load(edir / "edit.json")
    if not e:
        raise SystemExit("edit.json no existe")
    return e


def media_dir(e):
    d = ROOT / "public" / "edits" / e["id"]
    d.mkdir(parents=True, exist_ok=True)
    return d


def rel(p):
    return str(Path(p).resolve().relative_to(ROOT))


def info(path):
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path)], capture_output=True, text=True)
    s = r.stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", s)
    dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else 0.0
    v = re.search(r"Video: .*?, (\d{2,5})x(\d{2,5})", s)
    rot = re.search(r"rotation of (-?[\d.]+)|rotate\s*:\s*(-?\d+)", s)
    w, h = (int(v.group(1)), int(v.group(2))) if v else (0, 0)
    if rot and abs(float(rot.group(1) or rot.group(2))) % 180 == 90:
        w, h = h, w
    return {"duration": round(dur, 3), "width": w, "height": h, "hasVideo": bool(v), "hasAudio": "Audio:" in s}


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(f"ffmpeg falló: {r.stderr.strip()[-600:]}")
    return r


# ---------------- prepare ----------------
def step_prepare(edir):
    e = edit_of(edir)
    out = media_dir(e)
    raws = sorted(p for p in (edir / "raw").glob("*") if p.suffix.lower() in VIDEO_EXT | AUDIO_EXT)
    if not raws:
        raise SystemExit("No hay brutos en raw/. Sube al menos un video o audio.")
    (edir / "thumbs").mkdir(exist_ok=True)
    sources = []
    color_clips = []
    for n, raw in enumerate(raws, 1):
        meta = info(raw)
        log(f"[{n}/{len(raws)}] {raw.name} · {meta['duration']:.1f}s · {meta['width']}x{meta['height']}")
        if meta["hasVideo"] and raw.suffix.lower() in VIDEO_EXT:
            dest = out / f"src-{n}.mp4"
            long_side = 1920
            vf = (f"fps=30,scale='if(gt(iw,ih),min({long_side},iw),-2)':'if(gt(iw,ih),-2,min({long_side},ih))',"
                  "setsar=1,format=yuv420p")
            if e.get("color"):
                # CINEMATIC COLOR from the camera original (10-bit log), before anything is reduced to 8 bit
                import cinecolor
                (edir / "color").mkdir(exist_ok=True)
                lut = edir / "color" / f"src-{n}.cube"
                log(f"Color: analizando {raw.name}")
                plan = cinecolor.plan_clip(raw, e.get("colorCam", "auto"), e.get("colorStock", "auto"), lut)
                vf = cinecolor.vf_chain(lut, cinecolor.ff_info(raw), long_side, e.get("colorGrain", "35mm"))
                color_clips.append({"n": n, "name": raw.name, **{k: plan[k] for k in ("cam", "camLabel", "stock", "pre")},
                                    "why": plan["detected"]["why"]})
                log(f"Color: {plan['camLabel']} · película {plan['stock']}")
            audio = ["-c:a", "aac", "-b:a", "192k", "-ar", "48000"] if meta["hasAudio"] else ["-an"]
            run([FFMPEG, "-y", "-loglevel", "error", "-i", str(raw), "-filter_complex" if e.get("color") else "-vf", vf,
                 "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
                 *(["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709"] if e.get("color") else []),
                 *audio, "-movflags", "+faststart", str(dest)])
            m2 = info(dest)
            sc.grab(dest, min(1.0, m2["duration"] / 2), edir / "thumbs" / f"src-{n}.jpg", width=360)
            kind = "video"
        else:
            dest = out / f"src-{n}.m4a"
            run([FFMPEG, "-y", "-loglevel", "error", "-i", str(raw), "-vn", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", str(dest)])
            m2 = info(dest)
            kind = "audio"
        sources.append({"n": n, "name": raw.name, "kind": kind, "file": rel(dest),
                        "duration": m2["duration"], "width": m2["width"], "height": m2["height"]})
    save(edir / "sources.json", {"sources": sources})
    if e.get("color"):
        save(edir / "color.json", {"look": "CINEMATIC COLOR", "grain": e.get("colorGrain", "35mm"), "clips": color_clips})
    log(f"✓ {len(sources)} fuente(s) listas en {rel(out)}")


# ---------------- transcribe ----------------
def sentences(words, max_words=14):
    """Group words into readable lines for transcript.txt (punctuation or every ~14 words)."""
    out, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r"[.?!]$", w["text"].strip()) or len(cur) >= max_words:
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def step_transcribe(edir):
    e = edit_of(edir)
    srcs = load(edir / "sources.json", {}).get("sources", [])
    wdir = sc.whisper_dir()
    model = sc.whisper_model(wdir)
    if not wdir or not model:
        raise SystemExit("No encontré whisper.cpp (o su modelo). Corre el chequeo de instalación de SKILL CREATOR.")
    env = {**os.environ, "WHISPER_DIR": str(wdir), "SC_FFMPEG": FFMPEG}
    lang = e.get("language") or "es"
    tdir = edir / "transcripts"
    tdir.mkdir(exist_ok=True)
    result, lines = [], []
    for s in srcs:
        wj = tdir / f"src-{s['n']}.json"
        log(f"Transcribiendo fuente {s['n']} ({s['duration']:.0f}s, {lang})…")
        r = subprocess.run([NODE, str(APP_DIR / "py" / "transcribe.mjs"), str(ROOT / s["file"]), str(wj),
                            "--model", model, "--language", lang], capture_output=True, text=True, env=env)
        if r.returncode != 0:
            raise SystemExit(f"whisper falló en la fuente {s['n']}: {r.stderr.strip()[-400:]}")
        words = load(wj, []) or []
        result.append({"n": s["n"], "words": words})
        lines.append(f"## Fuente {s['n']} · {s['name']}")
        for g in sentences(words):
            lines.append(f"[{sc.fmt_t(g[0]['startMs'] / 1000)}] " + " ".join(w["text"].strip() for w in g))
        lines.append("")
    save(edir / "transcript.json", {"language": lang, "sources": result})
    (edir / "transcript.txt").write_text("\n".join(lines))
    log(f"✓ {sum(len(r['words']) for r in result)} palabras")


# ---------------- cut ----------------
def silences(path, max_gap, noise="-30"):
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path), "-af", f"silencedetect=noise={noise}dB:d={max_gap}",
                        "-vn", "-f", "null", "-"], capture_output=True, text=True)
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    return starts, ends


def keep_segments(dur, starts, ends, max_gap, pad):
    remove = []
    for i, s in enumerate(starts):
        en = ends[i] if i < len(ends) else dur
        a = 0.0 if s <= 0.05 else s + pad
        b = dur if en >= dur - 0.05 else en - pad
        if b - a > 0.01:
            remove.append((a, b))
    keep, t = [], 0.0
    for a, b in remove:
        if a > t + 0.02:
            keep.append((round(t, 3), round(a, 3)))
        t = max(t, b)
    if dur > t + 0.02:
        keep.append((round(t, 3), round(dur, 3)))
    return keep


def remap(words, keep):
    out, offset_list, acc = [], [], 0.0
    for a, b in keep:
        offset_list.append((a, b, acc))
        acc += b - a
    for w in words:
        s, e = w["startMs"] / 1000, w["endMs"] / 1000
        for a, b, off in offset_list:
            if a - 0.05 <= s <= b + 0.05:
                ns = max(0.0, min(s, b) - a) + off
                ne = max(ns + 0.04, min(e, b) - a + off)
                out.append({**w, "startMs": round(ns * 1000), "endMs": round(ne * 1000)})
                break
    return out


# ---------------- cut by script ----------------
import unicodedata
from difflib import SequenceMatcher


def norm(t):
    t = unicodedata.normalize("NFD", str(t).lower())
    return re.sub(r"[^a-z0-9ñ]+", "", "".join(c for c in t if unicodedata.category(c) != "Mn"))


def script_sentences(text):
    """Script lines to match: split on . ? ! and line breaks; very short ones join the next one."""
    parts = [p.strip() for p in re.split(r"(?<=[.?!…])\s+|\n+", text) if p.strip()]
    parts = [p for p in parts if not re.match(r"^(\[|\(|#|-{2,}|gancho|hook|cta|escena|beat)\b", p.lower()) or len(p.split()) > 3]
    out, carry = [], ""
    for p in parts:
        cur = (carry + " " + p).strip()
        toks = [norm(w) for w in cur.split() if norm(w)]
        if len(toks) < 3:
            carry = cur
            continue
        out.append({"text": cur, "toks": toks})
        carry = ""
    if carry and out:
        out[-1]["text"] += " " + carry
        out[-1]["toks"] += [norm(w) for w in carry.split() if norm(w)]
    elif carry:
        out.append({"text": carry, "toks": [norm(w) for w in carry.split() if norm(w)]})
    return out


def match_script(sentences, flat):
    """For each script line find its takes in the transcript (in order) and keep the last good one."""
    toks = [w["norm"] for w in flat]
    N, pos, report = len(toks), 0, []
    for si, s in enumerate(sentences):
        L = len(s["toks"])
        sset = set(s["toks"])
        limit = min(N, pos + L * 10 + 150)
        cands = []
        for i in range(pos, limit):
            if toks[i] not in sset and (i + 1 >= N or toks[i + 1] not in sset):
                continue
            best = None
            for L2 in sorted({max(1, round(L * 0.8)), L, round(L * 1.25)}):
                win = toks[i:i + L2]
                if len(set(win) & sset) < 0.5 * L:
                    continue
                sm = SequenceMatcher(None, s["toks"], win, autojunk=False)
                r = sm.ratio()
                if not best or r > best[0]:
                    blocks = [b for b in sm.get_matching_blocks() if b.size]
                    best = (r, i + blocks[0].b, i + blocks[-1].b + blocks[-1].size - 1)
            if best and best[0] >= 0.6:
                cands.append(best)
        # distinct takes: best first, drop overlapping candidates
        takes = []
        for c in sorted(cands, key=lambda c: -c[0]):
            if all(c[2] < t[1] or c[1] > t[2] for t in takes):
                takes.append(c)
        if not takes:
            report.append({"line": si + 1, "text": s["text"], "found": False, "takes": 0})
            continue
        top = max(t[0] for t in takes)
        good = [t for t in takes if t[0] >= top - 0.12]
        chosen = max(good, key=lambda t: t[1])  # the last good take
        a, b = flat[chosen[1]], flat[chosen[2]]
        report.append({"line": si + 1, "text": s["text"], "found": True, "takes": len(takes), "score": round(chosen[0], 2),
                       "source": a["n"], "start": round(a["startMs"] / 1000, 2), "end": round(b["endMs"] / 1000, 2),
                       "said": " ".join(w["text"].strip() for w in flat[chosen[1]:chosen[2] + 1]),
                       "i0": chosen[1], "i1": chosen[2]})
        pos = chosen[2] + 1
    return report


def subtract(segs, holes):
    out = []
    for a, b in segs:
        cur = [(a, b)]
        for ha, hb in holes:
            nxt = []
            for x, y in cur:
                if hb <= x or ha >= y:
                    nxt.append((x, y))
                else:
                    if ha > x + 0.02:
                        nxt.append((x, ha))
                    if hb < y - 0.02:
                        nxt.append((hb, y))
            cur = nxt
        out += cur
    return out


def step_cut_script(edir, e, srcs, words_by, max_gap):
    sentences = script_sentences(e.get("script", ""))
    flat = [{**w, "n": n, "norm": norm(w["text"])} for n in sorted(words_by) for w in words_by[n] if norm(w["text"])]
    report = match_script(sentences, flat)
    found = [r for r in report if r["found"]]
    log(f"Guion: {len(sentences)} frases · encontradas {len(found)} · faltan {len(report) - len(found)} · "
        f"frases con varias tomas: {sum(1 for r in found if r['takes'] > 1)}")
    if not found:
        raise SystemExit("No encontré el guion en lo que se dice en el video. Revisa que sea el guion correcto (o marca la edición como ya cortada).")
    dur = {s["n"]: s["duration"] for s in srcs}
    segs = []  # (source, a, b) in script order
    for r in found:
        a, b = max(0.0, r["start"] - 0.06), min(dur[r["source"]], r["end"] + 0.1)
        if segs and segs[-1][0] == r["source"] and segs[-1][1] <= a and a - segs[-1][2] <= 0.6:
            segs[-1] = (r["source"], segs[-1][1], max(b, segs[-1][2]))  # consecutive lines of the same take stay together
        else:
            segs.append((r["source"], a, b))
    if max_gap:
        pad = min(0.045, max_gap * 0.35)
        holes = {}
        for s in srcs:
            st, en = silences(ROOT / s["file"], max_gap)
            holes[s["n"]] = [(x + pad, (en[i] if i < len(en) else s["duration"]) - pad) for i, x in enumerate(st)]
        segs = [(n, a, b) for n, sa, sb in segs for a, b in subtract([(sa, sb)], holes[n])]
    segs = [(n, round(a, 3), round(b, 3)) for n, a, b in segs if b - a > 0.05]
    kind = "video" if any(s["kind"] == "video" for s in srcs) else "audio"
    out_dir = media_dir(e)
    dest = out_dir / ("cut-1.mp4" if kind == "video" else "cut-1.m4a")
    ns = sorted({n for n, _, _ in segs})
    inputs = {n: k for k, n in enumerate(ns)}
    first = next(s for s in srcs if s["n"] == ns[0])
    W, H = first.get("width") or 1080, first.get("height") or 1920
    parts, labels = [], []
    for k, (n, a, b) in enumerate(segs):
        i = inputs[n]
        if kind == "video":
            parts.append(f"[{i}:v]trim=start={a}:end={b},setpts=PTS-STARTPTS,scale={W}:{H}:force_original_aspect_ratio=decrease,"
                         f"pad={W}:{H}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30[v{k}]")
        parts.append(f"[{i}:a]atrim=start={a}:end={b},asetpts=PTS-STARTPTS[a{k}]")
        labels.append((f"[v{k}]" if kind == "video" else "") + f"[a{k}]")
    v1 = 1 if kind == "video" else 0
    graph = ";".join(parts) + ";" + "".join(labels) + f"concat=n={len(segs)}:v={v1}:a=1" + ("[v][a]" if v1 else "[a]")
    script = edir / "cut-script.filter"
    script.write_text(graph)
    base = [FFMPEG, "-y", "-loglevel", "error"]
    for n in ns:
        base += ["-i", str(ROOT / next(s for s in srcs if s["n"] == n)["file"])]
    maps = (["-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18"] if v1 else ["-map", "[a]"]) + \
        ["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(dest)]
    r = subprocess.run([*base, "-/filter_complex", str(script), *maps], capture_output=True, text=True)
    if r.returncode != 0:
        run([*base, "-filter_complex_script", str(script), *maps])
    script.unlink(missing_ok=True)
    # words on the new timeline, in script order
    words, off = [], 0.0
    for n, a, b in segs:
        for w in words_by[n]:
            s0, s1 = w["startMs"] / 1000, w["endMs"] / 1000
            if s0 >= a - 0.02 and s0 < b:
                ns0 = s0 - a + off
                words.append({**w, "startMs": round(ns0 * 1000), "endMs": round(min(s1 - a, b - a) * 1000 + off * 1000)})
        off += b - a
    for r in report:
        r.pop("i0", None), r.pop("i1", None)
    save(edir / "script_match.json", {"lines": report, "found": len(found), "total": len(report),
                                     "missing": [r["text"] for r in report if not r["found"]]})
    return [{"n": 1, "file": rel(dest), "duration": info(dest)["duration"], "segments": [[n, a, b] for n, a, b in segs],
             "words": words, "cut": True, "mode": "script", "maxGap": max_gap}]


def step_cut(edir):
    e = edit_of(edir)
    style = e.get("styleConfig") or {}
    max_gap = style.get("cutGaps")
    if e.get("alreadyCut"):
        srcs = load(edir / "sources.json", {}).get("sources", [])
        words_by = {t["n"]: t["words"] for t in load(edir / "transcript.json", {}).get("sources", [])}
        log("El video ya viene cortado: no se corta nada (ni silencios ni frases).")
        save(edir / "cut.json", {"sources": [{"n": s["n"], "file": s["file"], "duration": s["duration"], "segments": [[0, s["duration"]]],
                                               "words": words_by.get(s["n"], []), "cut": False, "mode": "already-cut"} for s in srcs]})
        return
    if (e.get("script") or "").strip():
        srcs = load(edir / "sources.json", {}).get("sources", [])
        words_by = {t["n"]: t["words"] for t in load(edir / "transcript.json", {}).get("sources", [])}
        res = step_cut_script(edir, e, srcs, words_by, max_gap)
        save(edir / "cut.json", {"sources": res})
        log(f"✓ cortado según el guion: {res[0]['duration']:.1f}s en {len(res[0]['segments'])} tramos")
        return
    srcs = load(edir / "sources.json", {}).get("sources", [])
    words_by = {t["n"]: t["words"] for t in load(edir / "transcript.json", {}).get("sources", [])}
    out_dir = media_dir(e)
    res = []
    for s in srcs:
        words = words_by.get(s["n"], [])
        if not max_gap:
            log(f"Fuente {s['n']}: este estilo no corta silencios automáticamente (se decide en el scene plan).")
            res.append({"n": s["n"], "file": s["file"], "duration": s["duration"], "segments": [[0, s["duration"]]], "words": words, "cut": False})
            continue
        pad = min(0.045, max_gap * 0.35)
        st, en = silences(ROOT / s["file"], max_gap)
        keep = keep_segments(s["duration"], st, en, max_gap, pad)
        removed = s["duration"] - sum(b - a for a, b in keep)
        log(f"Fuente {s['n']}: {len(keep)} tramos, quito {removed:.1f}s de silencios > {max_gap}s")
        ext = ".mp4" if s["kind"] == "video" else ".m4a"
        dest = out_dir / f"cut-{s['n']}{ext}"
        expr = "+".join(f"between(t,{a:.3f},{b:.3f})" for a, b in keep)
        script = edir / f"cut-{s['n']}.filter"
        if s["kind"] == "video":
            script.write_text(f"[0:v]select='{expr}',setpts=N/FRAME_RATE/TB[v];[0:a]aselect='{expr}',asetpts=N/SR/TB[a]")
            maps = ["-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-c:a", "aac", "-b:a", "192k"]
        else:
            script.write_text(f"[0:a]aselect='{expr}',asetpts=N/SR/TB[a]")
            maps = ["-map", "[a]", "-c:a", "aac", "-b:a", "192k"]
        has_audio = s["kind"] == "audio" or info(ROOT / s["file"])["hasAudio"]
        if not has_audio:
            log(f"Fuente {s['n']}: sin audio, no hay silencios que cortar.")
            res.append({"n": s["n"], "file": s["file"], "duration": s["duration"], "segments": [[0, s["duration"]]], "words": words, "cut": False})
            continue
        base = [FFMPEG, "-y", "-loglevel", "error", "-i", str(ROOT / s["file"])]
        tail = [*maps, "-movflags", "+faststart", str(dest)]
        # ffmpeg 7.1+ reads option values from a file with "-/option"; older builds use -filter_complex_script
        r = subprocess.run([*base, "-/filter_complex", str(script), *tail], capture_output=True, text=True)
        if r.returncode != 0:
            run([*base, "-filter_complex_script", str(script), *tail])
        script.unlink(missing_ok=True)
        res.append({"n": s["n"], "file": rel(dest), "duration": info(dest)["duration"], "segments": keep,
                    "words": remap(words, keep), "cut": True, "maxGap": max_gap})
    save(edir / "cut.json", {"sources": res})
    log("✓ cortes listos")


# ---------------- refs (plan media) ----------------
def step_refs(edir):
    plan = load(edir / "plan.json", {}) or {}
    cut = {s["n"]: s for s in load(edir / "cut.json", {}).get("sources", [])}
    (edir / "scenes").mkdir(exist_ok=True)
    (edir / "refs").mkdir(exist_ok=True)
    index = load(edir / "refs" / "index.json", {}) or {}
    for sc_ in plan.get("scenes", []):
        sid = re.sub(r"[^\w-]", "", str(sc_.get("id", "")))
        if not sid:
            continue
        src = cut.get(int(sc_.get("source") or 1))
        if src and src["file"].endswith(".mp4"):
            t = float(sc_.get("start") or 0) + min(0.4, (float(sc_.get("end") or 0) - float(sc_.get("start") or 0)) / 2)
            sc.grab(ROOT / src["file"], max(0, t), edir / "scenes" / f"{sid}.jpg", width=270)
        # main reference + up to 2 alternatives; a clip is re-cut when its video/second changes
        options = [sc_.get("ref") or {}] + list(sc_.get("alts") or [])[:2]
        for k, ref in enumerate(options):
            video = ref.get("video")
            name = f"{sid}.mp4" if k == 0 else f"{sid}-{k + 1}.mp4"
            dest = edir / "refs" / name
            key = f"{video}@{ref.get('t')}"
            if not video or not (ROOT / video).exists():
                if video:
                    log(f"  ✗ {sid}: no existe {video}")
                dest.unlink(missing_ok=True)
                index.pop(name, None)
                continue
            if dest.exists() and index.get(name) == key:
                continue
            t = max(0.0, float(ref.get("t") or 0) - 0.5)
            subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-ss", f"{t:.2f}", "-i", str(ROOT / video), "-t", "3.2",
                            "-vf", "scale=-2:360,fps=30", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "28",
                            "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(dest)])
            index[name] = key
    save(edir / "refs" / "index.json", index)
    missing = [str(x.get("id")) for x in plan.get("scenes", []) if not ((x.get("ref") or {}).get("video") and (ROOT / x["ref"]["video"]).exists())]
    if missing:
        log(f"  ⚠ escenas sin referencia visual: {', '.join(missing)}")
    log("✓ frames y referencias del plan")


# ---------------- audio enhancement (Adobe Podcast) ----------------
def audio_targets(edir, e):
    """The files whose voice gets enhanced: the sources (before transcribing) or, for an edit that
    is already built, the cut files (same timeline, so the build stays in sync)."""
    if e.get("enhanceTarget") == "cut":
        return [s["file"] for s in load(edir / "cut.json", {}).get("sources", [])]
    return [s["file"] for s in load(edir / "sources.json", {}).get("sources", [])]


def step_audioprep(edir):
    e = edit_of(edir)
    adir = edir / "audio"
    adir.mkdir(exist_ok=True)
    files = []
    for f in audio_targets(edir, e):
        src = ROOT / f
        if not info(src)["hasAudio"]:
            log(f"{f}: sin audio, se salta")
            continue
        name = Path(f).stem + ".wav"
        run([FFMPEG, "-y", "-loglevel", "error", "-i", str(src), "-vn", "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", str(adir / name)])
        files.append({"media": f, "wav": name, "duration": info(adir / name)["duration"]})
        log(f"✓ {name} ({files[-1]['duration']:.1f}s)")
    if not files:
        raise SystemExit("Ninguna fuente tiene audio para mejorar.")
    save(adir / "audio.json", {"target": e.get("enhanceTarget") or "sources", "files": files})


def loudness(path):
    """Integrated loudness, true peak and LRA (EBU R128) with loudnorm's analysis pass."""
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path), "-af", "loudnorm=print_format=json", "-vn", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r.stderr, re.S)
    return json.loads(m.group(0)) if m else None


def step_audiomix(edir):
    e = edit_of(edir)
    meta = load(edir / "audio" / "audio.json", {}) or {}
    done = 0
    for item in meta.get("files", []):
        enh = next(iter(sorted((edir / "audio").glob(Path(item["wav"]).stem + ".enhanced.*"))), None)
        if not enh:
            raise SystemExit(f"Falta el audio mejorado de {item['wav']}")
        media = ROOT / item["media"]
        orig = media.with_name(media.stem + ".orig" + media.suffix)
        if not orig.exists():
            shutil.copy2(media, orig)  # keep the untouched file once
        dur = info(orig)["duration"]
        tmp = media.with_name(media.stem + ".mix" + media.suffix)
        # Adobe returns the voice quieter: bring it back to the original's loudness (two-pass loudnorm, linear)
        lo, le = loudness(orig), loudness(enh)
        target = max(-16.0, min(-10.0, float(lo["input_i"]))) if lo and lo["input_i"] not in ("-inf", "inf") else -14.0
        norm = ""
        if le and le["input_i"] not in ("-inf", "inf"):
            # gentle compression + gain + peak limiter (-1 dBFS); the gain is corrected by measuring the
            # result (up to 3 passes) so the voice lands on the original's loudness
            gain = target - float(le["input_i"])
            probe_wav = edir / "audio" / f".{Path(item['wav']).stem}.level.wav"
            for _ in range(3):
                chain = (f"acompressor=threshold=-24dB:ratio=2:attack=10:release=120,volume={gain:.2f}dB,"
                         "alimiter=limit=0.89:attack=5:release=60:level=false")
                run([FFMPEG, "-y", "-loglevel", "error", "-i", str(enh), "-af", chain, "-c:a", "pcm_s16le", str(probe_wav)])
                got = loudness(probe_wav)
                miss = target - float(got["input_i"]) if got else 0
                if abs(miss) < 0.4:
                    break
                gain += miss
            probe_wav.unlink(missing_ok=True)
            norm = chain + ","
            log(f"  volumen: original {float(lo['input_i']) if lo else 0:.1f} LUFS · mejorado {float(le['input_i']):.1f} → {target:.1f} LUFS")
        if media.suffix == ".mp4":
            cmd = [FFMPEG, "-y", "-loglevel", "error", "-i", str(orig), "-i", str(enh), "-map", "0:v", "-map", "1:a",
                   "-c:v", "copy", "-af", f"{norm}aresample=48000,apad,atrim=0:{dur:.3f}", "-c:a", "aac", "-b:a", "192k",
                   "-movflags", "+faststart", str(tmp)]
        else:
            cmd = [FFMPEG, "-y", "-loglevel", "error", "-i", str(enh), "-af", f"{norm}aresample=48000,apad,atrim=0:{dur:.3f}",
                   "-c:a", "aac", "-b:a", "192k", str(tmp)]
        run(cmd)
        tmp.replace(media)
        done += 1
        log(f"✓ voz mejorada en {item['media']}")
    if meta.get("target") == "cut":
        # the edit was already built: a new version so the preview renders again with the new voice
        b = load(edir / "build.json")
        if b:
            b["version"] = int(b.get("version") or 1) + 1
            save(edir / "build.json", b)
            hist = load(edir / "history.json", []) or []
            hist.append({"type": "audio", "version": b["version"], "notes": "Audio mejorado con Adobe Podcast", "items": [],
                         "at": time.strftime("%Y-%m-%dT%H:%M:%S")})
            save(edir / "history.json", hist)
            log(f"→ versión {b['version']}: la vista previa se renderiza de nuevo")
    log(f"✓ {done} archivo(s) con la voz mejorada")


# ---------------- preview / export (Remotion) ----------------
def remotion_bin():
    b = ROOT / "node_modules" / ".bin" / "remotion"
    if not b.exists():
        raise SystemExit("No encuentro Remotion (node_modules/.bin/remotion). Corre npm install en el proyecto.")
    return str(b)


def render(comp, dest, extra, codec="h264"):
    env = {**os.environ, "PATH": f"{Path(NODE).parent}:{os.environ.get('PATH', '')}"}
    cmd = [remotion_bin(), "render", comp, str(dest), f"--codec={codec}", "--log=info", *extra]
    log("$ remotion render " + comp)
    p = subprocess.Popen(cmd, cwd=str(ROOT), stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env=env)
    last = 0.0
    tail = []
    for line in p.stdout:
        line = line.rstrip()
        tail = (tail + [line])[-40:]
        # progress lines repeat a lot: print at most every 3 s
        if re.search(r"Rendered|Encoded|Bundling|Rendering", line):
            if time.time() - last > 3:
                log(line)
                last = time.time()
        elif line.strip():
            log(line)
    if p.wait() != 0:
        raise SystemExit("El render falló:\n" + "\n".join(tail[-15:]))


def step_preview(edir):
    b = load(edir / "build.json")
    if not b:
        raise SystemExit("build.json no existe")
    v = int(b.get("version") or 1)
    pdir = edir / "previews"
    pdir.mkdir(exist_ok=True)
    dest = pdir / f"v{v}.mp4"
    render(b["compositionId"], dest, ["--scale=0.5", "--crf=26", "--concurrency=50%"])
    dur = info(dest)["duration"] or 1
    fps = min(1.0, 40 / dur)
    cols = 8 if (b.get("width", 1080) < b.get("height", 1920)) else 5
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", str(dest), "-vf",
                    f"fps={fps:.4f}:round=up,scale=200:-2,tile={cols}x5", "-frames:v", "1", "-q:v", "4",
                    str(pdir / f"v{v}_sheet.jpg")])
    save(edir / "preview.json", {"version": v, "file": f"previews/v{v}.mp4", "sheet": f"previews/v{v}_sheet.jpg",
                                 "duration": dur, "at": time.strftime("%Y-%m-%dT%H:%M:%S")})
    log(f"✓ vista previa v{v} ({dur:.1f}s)")


def step_export(edir):
    b = load(edir / "build.json")
    req = load(edir / "export.request.json")
    if not b or not req:
        raise SystemExit("Falta build.json o la orden de exportar")
    exports = ROOT / "EXPORTS"
    exports.mkdir(exist_ok=True)
    title = re.sub(r"[/:\\]", "-", req["title"]).strip() or "Edicion"
    dest = exports / f"{title}.mp4"
    # render in the edit folder, never as a ".name" file in EXPORTS/: when EXPORTS/ syncs with iCloud
    # (Desktop & Documents), iCloud marks dot files hidden and puts the flag back after the rename
    tmp = edir / "export.rendering.mp4"
    codec = "h265" if req.get("codec") == "h265" else "h264"
    resolution = "4k" if req.get("resolution") == "4k" else "1080"
    # the composition's short side (1080 for 1080x1920 or 1920x1080) is scaled to 1080 or 2160
    short = min(int(b.get("width") or 1080), int(b.get("height") or 1920)) or 1080
    scale = (2160 if resolution == "4k" else 1080) / short
    extra = ["--crf=18" if codec == "h264" else "--crf=20", "--concurrency=75%"]
    if abs(scale - 1) > 1e-6:
        extra.append(f"--scale={scale:g}")
    log(f"→ {'4K' if resolution == '4k' else '1080p'} · {'H.265' if codec == 'h265' else 'H.264'}")
    render(b["compositionId"], tmp, extra, codec)
    if codec == "h265":
        # Remotion tags HEVC as hev1; QuickTime, iPhone and Instagram want hvc1 (remux only, no re-encode)
        tagged = edir / "export.hvc1.mp4"
        run([FFMPEG, "-y", "-loglevel", "error", "-i", str(tmp), "-map", "0", "-c", "copy", "-tag:v", "hvc1",
             "-movflags", "+faststart", str(tagged)])
        tagged.replace(tmp)
    shutil.move(str(tmp), str(dest))  # works even if EXPORTS/ is on another disk
    if sys.platform == "darwin":
        # belt and braces: the final file must never carry the hidden flag (Finder would not show it)
        subprocess.run(["chflags", "nohidden", str(dest)], check=False)
    save(edir / "export.json", {"version": int(b.get("version") or 1), "file": rel(dest), "title": title,
                                "resolution": resolution, "codec": codec,
                                "at": time.strftime("%Y-%m-%dT%H:%M:%S")})
    (edir / "export.request.json").unlink(missing_ok=True)
    log(f"✓ exportado: {rel(dest)}")


STEPS = {"audioprep": step_audioprep, "audiomix": step_audiomix, "prepare": step_prepare, "transcribe": step_transcribe, "cut": step_cut, "refs": step_refs,
         "preview": step_preview, "export": step_export}

if __name__ == "__main__":
    step, edir = sys.argv[1], Path(sys.argv[2]).resolve()
    STEPS[step](edir)
    (edir / f"{step}.done").write_text(time.strftime("%Y-%m-%dT%H:%M:%S"))
