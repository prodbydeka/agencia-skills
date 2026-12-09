#!/usr/bin/env python3
"""SKILL CREATOR worker. Mechanical steps of the pipeline (the AI steps are done by Claude).

Usage:  python3 -P sc.py <step> <project_dir>
Steps:
  scan      list the creator's reels/tiktoks          -> candidates.json, thumbs/
            (source "local": the videos + docs in the user's own folder, nothing downloaded)
  previews  low-res copy + 8-frame strip of each one  -> previews/<id>.mp4, previews/<id>_strip.jpg
            and the best reference video              -> reference/best.mp4, reference/best_strip.jpg
  download  full-quality copies of selection.json     -> "<Name> References/NN.mp4", fuentes.txt
  frames    2 fps frames + labelled contact sheets    -> frames/rNN/, sheets/rNN_k.jpg
  apply     full-res screenshots listed in shots.json -> screenshots/CC_NN_rR_T.Ts.jpg
  analyze   whisper transcripts + pacing              -> transcripts/, pacing.json
  doctor    check the tools this Mac has (JSON)       -> stdout

Works on any Mac: tools are looked up on PATH and in the usual install folders (Homebrew,
~/.local, Python user bin). Overrides: SC_FFMPEG, SC_YTDLP, SC_NODE, WHISPER_DIR, SC_WHISPER_MODEL,
or "whisperDir" in ../config.local.json.

Each step writes <step>.done in the project folder when it finishes.
"""
import json
import os
import re
import shutil
import tempfile
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
except ImportError as _pil_err:  # only "doctor" may run without Pillow
    Image = ImageDraw = ImageFilter = ImageFont = None
    PIL_ERROR = str(_pil_err)
else:
    PIL_ERROR = ""

APP_DIR = Path(__file__).resolve().parents[1]
HOME = Path.home()
COMMON_BIN = ["/opt/homebrew/bin", "/usr/local/bin", str(HOME / ".local/bin"), str(HOME / "bin"),
              str(HOME / ".local/node/bin"), *sorted(str(p) for p in HOME.glob("Library/Python/*/bin"))]


def find_tool(name, env=None):
    """First match of: env override, PATH, the usual install folders."""
    if env and os.environ.get(env) and os.path.exists(os.environ[env]):
        return os.environ[env]
    found = shutil.which(name)
    if found:
        return found
    for d in COMMON_BIN:
        p = os.path.join(d, name)
        if os.path.exists(p):
            return p
    return None


def app_config():
    try:
        return json.loads((APP_DIR / "config.local.json").read_text())
    except Exception:
        return {}


def ytdlp_cmd():
    exe = find_tool("yt-dlp", "SC_YTDLP")
    if exe:
        return [exe]
    try:  # installed as a Python module only (pip install yt-dlp)
        import yt_dlp  # noqa: F401
        return [sys.executable, "-m", "yt_dlp"]
    except ImportError:
        return None


def whisper_dir():
    cands = [os.environ.get("WHISPER_DIR"), app_config().get("whisperDir"),
             str(APP_DIR.parent / "bin" / "whisper.cpp"), str(HOME / "whisper.cpp"),
             str(HOME / "bin" / "whisper.cpp"), str(HOME / "Developer" / "whisper.cpp"),
             str(HOME / "src" / "whisper.cpp")]
    for c in cands:
        if c and (Path(c) / "build" / "bin" / "whisper-cli").exists():
            return Path(c)
    return None


def whisper_model(wdir):
    names = [os.environ["SC_WHISPER_MODEL"]] if os.environ.get("SC_WHISPER_MODEL") else []
    names += ["large-v3-turbo", "large-v3", "medium", "small", "base"]
    for n in names:
        if wdir and (wdir / "models" / f"ggml-{n}.bin").exists():
            return n
    return None


YTDLP = ytdlp_cmd() or ["yt-dlp"]
FFMPEG = find_tool("ffmpeg", "SC_FFMPEG") or "ffmpeg"
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
IG_APP_ID = "936619743392459"
BROWSERS = ["chrome", "safari", "brave", "arc", "edge", "firefox", "chromium", "opera", "vivaldi"]


def log(*a):
    print(*a, flush=True)


def load(p, default=None):
    try:
        return json.loads(Path(p).read_text())
    except Exception:
        return default


def save(p, data):
    tmp = Path(str(p) + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2))
    tmp.replace(p)


def platform_of(url):
    u = url.lower()
    if "tiktok.com" in u:
        return "tiktok"
    if "instagram.com" in u:
        return "instagram"
    if "youtube.com" in u or "youtu.be" in u:
        return "youtube"
    return "other"


NODE = find_tool("node", "SC_NODE") or "node"


def yt_args(url):
    """YouTube needs a JS runtime for full formats (1080p); node is installed, deno isn't."""
    return ["--js-runtimes", f"node:{NODE}"] if platform_of(url) == "youtube" else []


def yt_channel(url):
    """Base channel URL from any channel link: /@handle, /channel/UC…, /c/name, /user/name."""
    m = re.search(r"youtube\.com/(@[A-Za-z0-9._-]+|channel/[A-Za-z0-9_-]+|c/[A-Za-z0-9._-]+|user/[A-Za-z0-9._-]+)", url)
    return f"https://www.youtube.com/{m.group(1)}" if m else None


def fmt_t(t):
    t = float(t)
    return f"{int(t // 60)}:{t % 60:04.1f}" if t >= 60 else f"{t:.1f}s"


def ig_username(url):
    m = re.search(r"instagram\.com/([A-Za-z0-9._]+)", url)
    if not m or m.group(1) in ("reel", "reels", "p", "stories", "explore"):
        return None
    return m.group(1)


def tt_username(url):
    m = re.search(r"tiktok\.com/@([A-Za-z0-9._]+)", url)
    return m.group(1) if m else None


# ---------- cookies (the user's logged-in browser session) ----------

NEEDS_CLAUDE = 3  # exit code: the profile can't be listed anonymously, Claude lists it from the browser


def find_browser(domain_hint, must_have=None):
    """Opt-in only: with SC_BROWSER=<browser> set, use that browser's session (yt-dlp cookie reader).
    By default the app never reads browser cookies."""
    if not os.environ.get("SC_BROWSER"):
        return None, None
    from yt_dlp.cookies import extract_cookies_from_browser
    for b in [os.environ["SC_BROWSER"]]:
        try:
            jar = extract_cookies_from_browser(b)
        except Exception:
            continue
        names = {c.name for c in jar if domain_hint in (c.domain or "")}
        if (must_have and must_have in names) or (not must_have and names):
            log(f"  sesión encontrada en {b}")
            return b, jar
    return None, None


def cookie_header(jar, domain):
    if not jar:
        return ""
    return "; ".join(f"{c.name}={c.value}" for c in jar if domain in (c.domain or ""))


def cookie_value(jar, domain, name):
    for c in jar or []:
        if domain in (c.domain or "") and c.name == name:
            return c.value
    return None


def http_json(url, headers, data=None):
    body = urllib.parse.urlencode(data).encode() if data else None
    req = urllib.request.Request(url, data=body, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())


def fetch(url, dest, headers=None):
    req = urllib.request.Request(url, headers=headers or {"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r, open(dest, "wb") as f:
        shutil.copyfileobj(r, f)


# ---------- scan ----------

def scan_instagram(proj, limit):
    user = ig_username(proj["creator"]["url"])
    if not user:
        raise SystemExit("No pude leer el usuario de Instagram del link del creador.")
    browser, jar = find_browser("instagram.com", "sessionid")
    h = {
        "User-Agent": UA,
        "Cookie": cookie_header(jar, "instagram.com") if jar else "",
        "X-IG-App-ID": IG_APP_ID,
        "X-CSRFToken": cookie_value(jar, "instagram.com", "csrftoken") or "",
        "X-Requested-With": "XMLHttpRequest",
        "Referer": f"https://www.instagram.com/{user}/reels/",
        "Origin": "https://www.instagram.com",
    }
    try:
        prof = http_json(f"https://www.instagram.com/api/v1/users/web_profile_info/?username={user}", h)
        u = prof["data"]["user"]
    except Exception as e:
        log(f"  Instagram no deja listar el perfil sin sesión ({e}).")
        log("  → Este paso lo termina Claude desde su navegador.")
        sys.exit(NEEDS_CLAUDE)
    uid = u["id"]
    info = {"handle": user, "fullName": u.get("full_name") or user, "browser": browser,
            "followers": (u.get("edge_followed_by") or {}).get("count")}
    log(f"  perfil: @{user} ({info['fullName']}), id {uid}")
    out, max_id = [], None
    while len(out) < limit:
        data = {"target_user_id": uid, "page_size": 12, "include_feed_video": "true"}
        if max_id:
            data["max_id"] = max_id
        r = http_json("https://www.instagram.com/api/v1/clips/user/", h, data)
        for it in r.get("items", []):
            m = it.get("media", it)
            code = m.get("code")
            if not code or m.get("media_type") != 2:
                continue
            cands = (m.get("image_versions2") or {}).get("candidates") or []
            out.append({
                "id": code,
                "url": f"https://www.instagram.com/reel/{code}/",
                "thumbUrl": cands[0]["url"] if cands else None,
                "caption": ((m.get("caption") or {}).get("text") or "")[:300],
                "views": m.get("play_count") or m.get("ig_play_count") or m.get("view_count"),
                "likes": m.get("like_count"),
                "duration": m.get("video_duration"),
                "takenAt": m.get("taken_at"),
            })
        log(f"  {len(out)} reels…")
        pi = r.get("paging_info") or {}
        if not pi.get("more_available") or not pi.get("max_id"):
            break
        max_id = pi["max_id"]
        time.sleep(1.2)
    return info, out[:limit]


def scan_tiktok(proj, limit):
    user = tt_username(proj["creator"]["url"])
    if not user:
        raise SystemExit("No pude leer el usuario de TikTok del link del creador (debe ser tiktok.com/@usuario).")
    browser, _ = find_browser("tiktok.com")
    cmd = [*YTDLP, "--flat-playlist", "-J", "--playlist-end", str(limit), f"https://www.tiktok.com/@{user}"]
    if browser:
        cmd[1:1] = ["--cookies-from-browser", browser]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0 or '"entries"' not in r.stdout:
        log("  yt-dlp no pudo listar el perfil de TikTok: " + r.stderr.strip()[-300:])
        log("  → Este paso lo termina Claude desde su navegador.")
        sys.exit(NEEDS_CLAUDE)
    data = json.loads(r.stdout)
    out = []
    for e in data.get("entries") or []:
        vid = str(e.get("id"))
        thumbs = e.get("thumbnails") or []
        out.append({
            "id": vid,
            "url": e.get("url") or f"https://www.tiktok.com/@{user}/video/{vid}",
            "thumbUrl": (thumbs[-1].get("url") if thumbs else e.get("thumbnail")),
            "caption": (e.get("title") or e.get("description") or "")[:300],
            "views": e.get("view_count"),
            "likes": e.get("like_count"),
            "duration": e.get("duration"),
            "takenAt": e.get("timestamp"),
        })
    info = {"handle": user, "fullName": data.get("uploader") or data.get("channel") or user, "browser": browser}
    return info, out


def scan_youtube(proj, limit):
    base = yt_channel(proj["creator"]["url"])
    if not base:
        raise SystemExit("No pude leer el canal de YouTube (usa youtube.com/@canal).")
    long_form = proj.get("format") == "long"
    tab = f"{base}/videos" if long_form else f"{base}/shorts"
    r = subprocess.run([*YTDLP, *yt_args(tab), "--flat-playlist", "-J", "--playlist-end", str(limit * 2 if long_form else limit), tab],
                       capture_output=True, text=True)
    if r.returncode != 0 or '"entries"' not in r.stdout:
        raise SystemExit("yt-dlp no pudo listar el canal de YouTube:\n" + r.stderr.strip()[-800:])
    data = json.loads(r.stdout)
    out = []
    for e in data.get("entries") or []:
        vid = str(e.get("id"))
        dur = e.get("duration")
        if long_form and dur and dur < 120:  # skip trailers / shorts that slip into /videos
            continue
        thumbs = e.get("thumbnails") or []
        out.append({
            "id": vid,
            "url": f"https://www.youtube.com/watch?v={vid}" if long_form else f"https://www.youtube.com/shorts/{vid}",
            "thumbUrl": thumbs[-1].get("url") if thumbs else None,
            "caption": (e.get("title") or "")[:300],
            "views": e.get("view_count"),
            "duration": dur,
            "takenAt": e.get("timestamp"),
        })
    info = {"handle": data.get("uploader_id") or base.rsplit("/", 1)[-1],
            "fullName": data.get("channel") or data.get("uploader") or base.rsplit("/", 1)[-1], "browser": None}
    log(f"  canal: {info['fullName']} ({len(out)} videos {'largos' if long_form else 'shorts'})")
    return info, out[:limit]


# ---------- source "local": the user's own edited videos ----------

VIDEO_EXT = {".mp4", ".mov", ".m4v", ".mkv", ".webm", ".avi", ".mxf"}
DOC_EXT = {".pdf", ".txt", ".md", ".rtf", ".docx", ".doc", ".pages", ".json", ".srt"}


def is_local(proj):
    return proj.get("source") == "local"


def local_dir(proj, pdir):
    d = proj.get("localDir") or "material"
    return Path(d) if os.path.isabs(d) else pdir / d


def local_id(stem, used):
    base = re.sub(r"[^a-z0-9]+", "-", stem.lower()).strip("-")[:40] or "video"
    i, cid = 2, base
    while cid in used:
        cid, i = f"{base}-{i}", i + 1
    used.add(cid)
    return cid


def scan_local(pdir, proj):
    root = local_dir(proj, pdir)
    if not root.is_dir():
        raise SystemExit(f"No encuentro la carpeta del material: {root}")
    files = sorted(f for f in root.rglob("*") if f.is_file() and not any(p.startswith(".") for p in f.relative_to(root).parts))
    vids = [f for f in files if f.suffix.lower() in VIDEO_EXT]
    docs = [f for f in files if f.suffix.lower() in DOC_EXT]
    log(f"Material propio: {root}  ({len(vids)} videos, {len(docs)} documentos)")
    used, items = set(), []

    def one(f):
        codec, dur, (w, h) = probe(f, size=True)
        return f, codec, dur, w, h

    with ThreadPoolExecutor(6) as ex:
        rows = list(ex.map(one, vids))
    for f, codec, dur, w, h in rows:
        if dur <= 0:
            log(f"  ✗ {f.name}: no es un video legible")
            continue
        items.append({"id": local_id(f.stem, used), "url": f"local:{f}", "file": str(f), "local": True,
                      "caption": str(f.relative_to(root).with_suffix("")), "duration": round(dur, 2),
                      "width": w, "height": h, "codec": codec, "size": f.stat().st_size,
                      "takenAt": int(f.stat().st_mtime)})
        log(f"  ✓ {f.name}  {fmt_t(dur)}  {w}x{h} {codec}")
    if not items:
        raise SystemExit("La carpeta no tiene videos (mp4, mov, m4v, mkv, webm).")
    vertical = sum(1 for x in items if x["height"] > x["width"])
    log(f"  {vertical} verticales, {len(items) - vertical} horizontales")
    info = {"handle": "material", "fullName": proj["creator"]["name"], "browser": None}
    save(pdir / "candidates.json", {"platform": "local", "creator": info, "scannedAt": int(time.time()), "dir": str(root),
                                    "docs": [{"name": str(d.relative_to(root)), "path": str(d), "size": d.stat().st_size} for d in docs],
                                    "items": items})
    log(f"Listo: {len(items)} videos y {len(docs)} documentos de contexto.")


def make_proxy(src, dest, long_side=1920):
    """1080p H.264 copy of a local reference (sources are often 4K HEVC 10-bit): fast to read for frames,
    whisper and screenshots, plays in every browser, and screenshots land on the 1080 canvas the skill measures."""
    if dest.exists() and dest.stat().st_size > 0:
        return True
    tmp = dest.with_name(f".{dest.stem}.{os.getpid()}.part.mp4")
    vf = f"scale='if(gt(iw,ih),min({long_side},iw),-2)':'if(gt(iw,ih),-2,min({long_side},ih))',format=yuv420p"
    for enc in (["-c:v", "h264_videotoolbox", "-b:v", "10M", "-allow_sw", "1"], ["-c:v", "libx264", "-crf", "18", "-preset", "veryfast"]):
        r = subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", str(src), "-map", "0:v:0", "-map", "0:a:0?", "-vf", vf,
                            *enc, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(tmp)], capture_output=True, text=True)
        if r.returncode == 0 and tmp.exists() and tmp.stat().st_size > 0:
            tmp.replace(dest)
            return True
        log(f"    ({enc[1]} falló: {r.stderr.strip()[-200:]})")
    tmp.unlink(missing_ok=True)
    return False


def step_scan(pdir):
    proj = load(pdir / "project.json")
    if is_local(proj):
        return scan_local(pdir, proj)
    limit = int(proj.get("scanLimit") or 60)
    plat = platform_of(proj["creator"]["url"])
    log(f"Escaneando {plat}: {proj['creator']['url']} (hasta {limit} videos)")
    if plat == "instagram":
        info, items = scan_instagram(proj, limit)
    elif plat == "tiktok":
        info, items = scan_tiktok(proj, limit)
    elif plat == "youtube":
        info, items = scan_youtube(proj, limit)
    else:
        raise SystemExit("El link del creador debe ser de Instagram, TikTok o YouTube.")
    # the best reference video should not be a candidate of itself
    best = proj.get("bestUrl", "")
    items = [c for c in items if c["id"] not in best]
    (pdir / "thumbs").mkdir(exist_ok=True)

    def thumb(c):
        if not c.get("thumbUrl"):
            return
        dest = pdir / "thumbs" / f"{c['id']}.jpg"
        try:
            fetch(c["thumbUrl"], dest)
            c["thumb"] = f"thumbs/{c['id']}.jpg"
        except Exception as e:
            log(f"  thumb {c['id']} falló: {e}")

    with ThreadPoolExecutor(6) as ex:
        list(ex.map(thumb, items))
    save(pdir / "candidates.json", {"platform": plat, "creator": info, "scannedAt": int(time.time()),
                                    "items": items})
    log(f"Listo: {len(items)} candidatos.")


# ---------- downloads ----------

def ytdlp_download(url, out_tmpl, quality, browser):
    if quality == "low":
        fmt = "b[height<=640][ext=mp4]/bv*[height<=640]+ba/w[ext=mp4]/w"
    else:  # H.264 up to 1080p (YouTube offers 4K VP9/AV1 we don't need)
        fmt = ("bv*[vcodec^=avc1][height<=1080]+ba[ext=m4a]/b[vcodec^=avc1][height<=1080]/"
               "bv*[height<=1080]+ba/b[height<=1080]/bv*+ba/b")
    cmd = [*YTDLP, *yt_args(url), "-q", "--no-warnings", "--no-playlist", "-f", fmt, "--merge-output-format", "mp4",
           "-o", out_tmpl, url]
    if browser:
        cmd[1:1] = ["--cookies-from-browser", browser]
    r = subprocess.run(cmd, capture_output=True, text=True)
    return r.returncode == 0, r.stderr[-600:]


def probe(path, size=False):
    """(codec, duration[, (w, h)]) read from ffmpeg's banner (ffprobe is not installed here)."""
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path)], capture_output=True, text=True)
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r.stderr)
    dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else 0.0
    c = re.search(r"Video: (\w+)", r.stderr)
    if not size:
        return (c.group(1) if c else ""), dur
    wh = re.search(r"Video: .*?, (\d{2,5})x(\d{2,5})", r.stderr)
    w, h = (int(wh.group(1)), int(wh.group(2))) if wh else (0, 0)
    if re.search(r"rotation of -?90|displaymatrix: rotation of -?90", r.stderr):
        w, h = h, w
    return (c.group(1) if c else ""), dur, (w, h)


def ensure_h264(path):
    """Browsers can't always play VP9/HEVC from IG/TikTok: re-encode to H.264 when needed."""
    if probe(path)[0] in ("h264", ""):
        return
    tmp = path.with_name(f"{path.stem}.{os.getpid()}.h264.mp4")
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", str(path), "-c:v", "libx264", "-crf", "18",
                    "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", str(tmp)],
                   check=True)
    tmp.replace(path)


def duration(path):
    return probe(path)[1]


def font(size):
    for f in ["/System/Library/Fonts/SFNSMono.ttf", "/System/Library/Fonts/Menlo.ttc",
              "/System/Library/Fonts/Helvetica.ttc"]:
        if os.path.exists(f):
            try:
                return ImageFont.truetype(f, size)
            except Exception:
                pass
    return ImageFont.load_default()


HTTP_IN = ["-reconnect", "1", "-reconnect_streamed", "1", "-reconnect_delay_max", "5"]


def src_in(video):
    """ffmpeg input args: local file, or a stream URL with reconnects (long reads over HTTP drop sometimes)."""
    return [*HTTP_IN, "-i", str(video)] if str(video).startswith("http") else ["-i", str(video)]


def grab(video, t, dest, width=None):
    vf = ["-vf", f"scale={width}:-2"] if width else []
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-ss", f"{t:.3f}", *src_in(video), "-frames:v", "1",
                    *vf, "-q:v", "3", str(dest)], check=False)
    return Path(dest).exists()


def stream_url(url, height=360):
    """Direct video URL (video-only when the platform splits it), so ffmpeg can read frames without downloading
    the file. URLs expire after a few hours: resolve a fresh one each time a step needs it."""
    fmt = (f"bv*[height<={height}][vcodec^=avc1]/bv*[height<={height}][ext=mp4]/bv*[height<={height}]/"
           f"b[height<={height}]/worst")
    r = subprocess.run([*YTDLP, *yt_args(url), "-g", "--no-warnings", "--no-playlist", "-f", fmt, url],
                       capture_output=True, text=True)
    lines = [l for l in r.stdout.splitlines() if l.startswith("http")]
    return lines[0] if lines else None


def streaming(proj):
    """storage "stream": references are kept as links and read straight from the platform (no video files).
    Default for long-form (YouTube videos are GBs); vertical reels still download (small, and the UI plays them)."""
    return proj.get("storage", "stream" if proj.get("format") == "long" else "download") == "stream"


class temp_video:
    """Low-res copy of a streamed reference in a temp folder, deleted on exit (with-block).
    Reading YouTube's stream straight with ffmpeg is throttled to ~1x realtime; yt-dlp fetches the
    whole 360p file in seconds. Local references are used as they are."""

    def __init__(self, pdir, v, height=360, tag="v"):
        self.pdir, self.v, self.height, self.tag, self.dir = pdir, v, height, tag, None

    def __enter__(self):
        v = self.v
        if v.get("file") and (self.pdir / v["file"]).exists():
            return self.pdir / v["file"]
        self.dir = Path(tempfile.mkdtemp(prefix=f".tmp-{self.tag}-r{v['n']:02d}-", dir=self.pdir))
        h = self.height
        fmt = f"bv*[height<={h}][vcodec^=avc1]/bv*[height<={h}]/b[height<={h}]/worst"
        err = ""
        for _ in range(2):
            r = subprocess.run([*YTDLP, *yt_args(v["url"]), "-q", "--no-warnings", "--no-playlist", "-f", fmt,
                                "-o", str(self.dir / "v.%(ext)s"), v["url"]], capture_output=True, text=True)
            got = [f for f in self.dir.glob("v.*") if not f.name.endswith(".part")]
            if r.returncode == 0 and got:
                return got[0]
            err = r.stderr.strip()[-200:]
        log(f"  ✗ r{v['n']:02d}: yt-dlp no pudo leer el video: {err}")
        return None

    def __exit__(self, *a):
        if self.dir:
            shutil.rmtree(self.dir, ignore_errors=True)


def video_src(pdir, v, height=360):
    """A reference's local file when it was downloaded, otherwise a fresh stream URL."""
    if v.get("file") and (pdir / v["file"]).exists():
        return pdir / v["file"]
    return stream_url(v["url"], height)


def strip(video, dest, n=8, w=180, dur=None, span=(0.0, 1.0)):
    d = dur or duration(video)
    if d <= 0:
        return False
    tmpdir = Path(dest).parent / (Path(dest).stem + "_tmp")
    tmpdir.mkdir(exist_ok=True)
    frames = []
    for i in range(n):
        t = d * (span[0] + (span[1] - span[0]) * (i + 0.5) / n)
        f = tmpdir / f"{i}.jpg"
        if grab(video, t, f, w):
            frames.append((t, f))
    if not frames:
        return False
    ims = [Image.open(f).convert("RGB") for _, f in frames]
    h = max(i.height for i in ims)
    sheet = Image.new("RGB", (w * len(ims) + 4 * (len(ims) - 1), h + 22), (12, 18, 25))
    dr = ImageDraw.Draw(sheet)
    fnt = font(13)
    for k, (im, (t, _)) in enumerate(zip(ims, frames)):
        x = k * (w + 4)
        sheet.paste(im, (x, 22))
        dr.text((x + 4, 4), fmt_t(t), fill=(202, 255, 219), font=fnt)
    sheet.save(dest, quality=85)
    shutil.rmtree(tmpdir, ignore_errors=True)
    return True


def step_previews(pdir):
    proj = load(pdir / "project.json")
    cands = load(pdir / "candidates.json")
    browser = (cands.get("creator") or {}).get("browser")
    (pdir / "previews").mkdir(exist_ok=True)
    (pdir / "reference").mkdir(exist_ok=True)

    best = pdir / "reference" / "best.mp4"
    if is_local(proj):
        return previews_local(pdir, proj, cands, best)
    if not best.exists():
        log("Descargando el mejor video de referencia…")
        ok, err = ytdlp_download(proj["bestUrl"], str(pdir / "reference" / "best.%(ext)s"), "high", browser)
        if not ok:
            raise SystemExit("No pude descargar el mejor video de referencia:\n" + err)
    ensure_h264(best)
    long_form = proj.get("format") == "long"
    w = 240 if long_form else 180
    strip(best, pdir / "reference" / "best_strip.jpg", n=16, w=w, span=(0.02, 0.97))

    items = cands["items"]

    def one(c):
        mp4 = pdir / "previews" / f"{c['id']}.mp4"
        st = pdir / "previews" / f"{c['id']}_strip.jpg"
        if st.exists():
            return
        if long_form:
            # 12 frames spread over the video, read straight from the stream (no full download)
            u = stream_url(c["url"])
            d = c.get("duration") or 0
            if not u or not d:
                log(f"  ✗ {c['id']}: no pude leer el stream")
                return
            if strip(u, st, n=12, w=w, dur=d, span=(0.03, 0.95)):
                log(f"  ✓ {c['id']}")
            return
        if not mp4.exists():
            ok, err = ytdlp_download(c["url"], str(pdir / "previews" / f"{c['id']}.%(ext)s"), "low", browser)
            if not ok:
                log(f"  ✗ {c['id']}: {err.strip().splitlines()[-1] if err.strip() else 'error'}")
                return
        if strip(mp4, st):
            log(f"  ✓ {c['id']}")

    log(f"Bajando previews de {len(items)} candidatos…")
    with ThreadPoolExecutor(6 if long_form else 4) as ex:
        list(ex.map(one, items))
    done = sum(1 for c in items if (pdir / "previews" / f"{c['id']}_strip.jpg").exists())
    log(f"Listo: {done}/{len(items)} previews con tira de frames.")


def previews_local(pdir, proj, cands, best):
    items = cands["items"]
    long_form = proj.get("format") == "long"
    w = 240 if long_form else 180
    pick = next((c for c in items if proj.get("bestFile") and c["file"] == proj["bestFile"]), None)
    if pick and not best.exists():
        log(f"Copia 1080p del mejor video: {Path(pick['file']).name}")
        make_proxy(Path(pick["file"]), best)
    if best.exists():
        strip(best, pdir / "reference" / "best_strip.jpg", n=16, w=w, span=(0.02, 0.97))

    def one(c):
        st = pdir / "previews" / f"{c['id']}_strip.jpg"
        if not st.exists() and strip(c["file"], st, n=12 if long_form else 10, w=w, dur=c.get("duration"), span=(0.02, 0.97)):
            log(f"  ✓ {c['id']}")

    log(f"Tiras de frames de {len(items)} videos (leídos de la carpeta, sin copiar)…")
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(one, items))
    done = sum(1 for c in items if (pdir / "previews" / f"{c['id']}_strip.jpg").exists())
    log(f"Listo: {done}/{len(items)} tiras.")


def download_local(pdir, proj, cands, sel):
    """Material propio: 1080p H.264 copies of the chosen videos in '<Name> References/NN.mp4' (originals untouched)."""
    by_id = {c["id"]: c for c in cands["items"]}
    refdir = pdir / proj["referencesDir"]
    refdir.mkdir(exist_ok=True)
    picked = [(n, s, by_id[s["id"]]) for n, s in enumerate(sel["selected"], 1) if s["id"] in by_id]
    best = pdir / "reference" / "best.mp4"
    if not best.exists() and sel.get("best") in by_id:
        log(f"Copia 1080p del mejor video (elegido por Claude): {Path(by_id[sel['best']]['file']).name}")
        if make_proxy(Path(by_id[sel["best"]]["file"]), best):
            strip(best, pdir / "reference" / "best_strip.jpg", n=16, w=240 if proj.get("format") == "long" else 180, span=(0.02, 0.97))
    log(f"Copias 1080p de {len(picked)} videos en '{proj['referencesDir']}' (los originales no se tocan)…")

    def one(args):
        n, s, c = args
        ok = make_proxy(Path(c["file"]), refdir / f"{n:02d}.mp4")
        log(f"  {'✓' if ok else '✗'} {n:02d}  {Path(c['file']).name}")

    with ThreadPoolExecutor(3) as ex:
        list(ex.map(one, picked))
    (refdir / "fuentes.txt").write_text("".join(f"{n:02d}  {c['file']}\n" for n, s, c in picked))
    vids = []
    for n, s, c in picked:
        f = refdir / f"{n:02d}.mp4"
        if f.exists():
            vids.append({"n": n, "id": s["id"], "file": f"{proj['referencesDir']}/{n:02d}.mp4", "url": c["url"],
                         "source": c["file"], "title": c.get("caption") or "", "duration": round(duration(f), 2)})
    save(pdir / "references.json", {"local": True, "videos": vids})
    log(f"Listo: {len(vids)}/{len(picked)} copias.")


def step_download(pdir):
    proj = load(pdir / "project.json")
    cands = load(pdir / "candidates.json")
    sel = load(pdir / "selection.json")
    browser = (cands.get("creator") or {}).get("browser")
    if is_local(proj):
        return download_local(pdir, proj, cands, sel)
    by_id = {c["id"]: c for c in cands["items"]}
    refdir = pdir / proj["referencesDir"]
    refdir.mkdir(exist_ok=True)
    lines = []
    picked = sel["selected"]
    numbered = list(enumerate(picked, 1))
    if streaming(proj):
        # no files: just the links (+ duration). frames, analyze and apply read from the stream.
        log(f"Modo streaming: guardo los links de {len(picked)} videos en '{proj['referencesDir']}' (sin descargar).")
        vids = []
        for n, s in numbered:
            c = by_id.get(s["id"], {"url": s.get("url")})
            vids.append({"n": n, "id": s["id"], "url": c["url"], "title": c.get("title") or c.get("caption") or "",
                         "duration": round(float(c.get("duration") or 0), 2), "stream": True})
            log(f"  ✓ {n:02d}  {c['url']}")
        (refdir / "fuentes.txt").write_text("".join(f"{v['n']:02d}  {v['url']}\n" for v in vids))
        save(pdir / "references.json", {"stream": True, "videos": vids})
        log(f"Listo: {len(vids)} links guardados.")
        return
    log(f"Descargando {len(picked)} videos en calidad completa a '{proj['referencesDir']}'…")

    def one(args):
        n, s = args
        c = by_id.get(s["id"], {"url": s.get("url")})
        dest = refdir / f"{n:02d}.mp4"
        if not dest.exists():
            ok, err = ytdlp_download(c["url"], str(refdir / f"{n:02d}.%(ext)s"), "high", browser)
            if not ok:
                log(f"  ✗ {n:02d} {c['url']}: {err.strip()[-200:]}")
                return
            ensure_h264(dest)
        log(f"  ✓ {n:02d}  {c['url']}")

    with ThreadPoolExecutor(3) as ex:
        list(ex.map(one, numbered))
    for n, s in numbered:
        c = by_id.get(s["id"], {"url": s.get("url")})
        lines.append(f"{n:02d}  {c['url']}")
    (refdir / "fuentes.txt").write_text("\n".join(lines) + "\n")
    # index used by the UI and later steps
    vids = []
    for n, s in numbered:
        f = refdir / f"{n:02d}.mp4"
        if f.exists():
            vids.append({"n": n, "id": s["id"], "file": f"{proj['referencesDir']}/{n:02d}.mp4",
                         "url": by_id.get(s["id"], {}).get("url", s.get("url")), "duration": round(duration(f), 2)})
    save(pdir / "references.json", {"videos": vids})
    log(f"Listo: {len(vids)}/{len(picked)} descargados.")


def thumb_sig(path):
    # blurred 16x9 luma: ignores small movement (gestures, handheld drift), reacts to cuts and graphics
    im = Image.open(path).convert("L").filter(ImageFilter.GaussianBlur(3)).resize((16, 9))
    return list(im.get_flattened_data() if hasattr(im, "get_flattened_data") else im.getdata())


def step_frames(pdir):
    proj = load(pdir / "project.json")
    refs = load(pdir / "references.json")
    (pdir / "frames").mkdir(exist_ok=True)
    (pdir / "sheets").mkdir(exist_ok=True)
    long_form = proj.get("format") == "long"
    # vertical: every 0.5 s, 6x4 sheets. Long horizontal: every 2 s, near-identical frames dropped
    # (a shot that doesn't change shows once, then every 24 s), 5x6 sheets.
    fps, cols, rows, w = (0.5, 5, 6, 320) if long_form else (2, 6, 4, 240)
    per = cols * rows
    fnt = font(16)
    sheets = []

    def extract(v):
        n = v["n"]
        fdir = pdir / "frames" / f"r{n:02d}"
        fdir.mkdir(exist_ok=True)
        if (fdir / ".complete").exists() or (any(fdir.iterdir()) and not v.get("stream")):
            return
        for f in fdir.glob("*.jpg"):
            f.unlink()
        r = None
        with temp_video(pdir, v, 360, "frames") as src:
            if src:
                # round=up: frame n is exactly at (n-1)/fps, so sheet labels match the full-res grab in "apply"
                # (the default rounding lands half an interval late: 1 s late at 0.5 fps)
                r = subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", str(src), "-an", "-vf",
                                    f"fps={fps}:round=up,scale={w}:-2", "-q:v", "4", str(fdir / "%05d.jpg")])
        if r and r.returncode == 0 and any(fdir.glob("*.jpg")):
            (fdir / ".complete").write_text("ok")
        else:
            log(f"  ✗ r{n:02d}: no pude sacar frames")

    with ThreadPoolExecutor(3 if refs.get("stream") else 1) as ex:
        list(ex.map(extract, refs["videos"]))
    for v in refs["videos"]:
        n = v["n"]
        fdir = pdir / "frames" / f"r{n:02d}"
        frames = [((int(f.stem) - 1) / fps, f) for f in sorted(fdir.glob("*.jpg"))]
        total = len(frames)
        if long_form:
            kept, last_sig, last_t = [], None, -999
            for t, f in frames:
                sig = thumb_sig(f)
                diff = 999 if last_sig is None else sum(abs(a - b) for a, b in zip(sig, last_sig)) / len(sig)
                if diff > 12 or t - last_t >= 24:
                    kept.append((t, f))
                    last_sig, last_t = sig, t
            frames = kept
        for k in range(0, len(frames), per):
            chunk = frames[k:k + per]
            ims = [Image.open(f).convert("RGB") for _, f in chunk]
            h = ims[0].height
            sheet = Image.new("RGB", (cols * (w + 6), rows * (h + 26)), (7, 18, 25))
            dr = ImageDraw.Draw(sheet)
            for i, (im, (t, _)) in enumerate(zip(ims, chunk)):
                x, y = (i % cols) * (w + 6), (i // cols) * (h + 26)
                sheet.paste(im, (x, y + 24))
                dr.text((x + 4, y + 4), f"r{n:02d}  {fmt_t(t)}  ({t:.1f})", fill=(202, 255, 219), font=fnt)
            name = f"r{n:02d}_{k // per + 1:02d}.jpg"
            sheet.save(pdir / "sheets" / name, quality=82)
            sheets.append({"video": n, "file": f"sheets/{name}", "from": chunk[0][0], "to": chunk[-1][0]})
        log(f"  ✓ r{n:02d}: {len(frames)} frames" + (f" (de {total}, sin repetidos)" if long_form else ""))
    save(pdir / "sheets.json", {"fps": fps, "format": proj.get("format", "short"), "sheets": sheets})
    log(f"Listo: {len(sheets)} hojas de contacto.")


def palette_of(files, k=6):
    """Dominant colors of a set of screenshots (median-cut over a small mosaic), most common first."""
    tiles = [Image.open(f).convert("RGB").resize((90, 160)) for f in files[:24]]
    if not tiles:
        return []
    mosaic = Image.new("RGB", (90 * len(tiles), 160))
    for i, t in enumerate(tiles):
        mosaic.paste(t, (i * 90, 0))
    q = mosaic.quantize(colors=k, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[: k * 3]
    counts = sorted(q.getcolors(), reverse=True)
    out = []
    for n, idx in counts:
        r, g, b = pal[idx * 3: idx * 3 + 3]
        out.append({"hex": f"#{r:02X}{g:02X}{b:02X}", "share": round(n / (mosaic.width * mosaic.height), 3)})
    return out


def step_apply(pdir):
    refs = {v["n"]: v for v in load(pdir / "references.json")["videos"]}
    shots = load(pdir / "shots.json")
    out = pdir / "screenshots"
    out.mkdir(exist_ok=True)
    # rebuild from scratch: shots may have been moved between categories or removed in the app
    for old in out.glob("*.jpg"):
        old.unlink()
    counters, files, by_cat, jobs = {}, [], {}, []
    keep = [s for s in shots["shots"] if not s.get("deleted")]
    for s in sorted(keep, key=lambda s: (str(s["category"]).zfill(2), s["video"], s["t"])):
        cat = str(s["category"]).zfill(2)
        counters[cat] = counters.get(cat, 0) + 1
        v = refs.get(int(s["video"]))
        if not v:
            continue
        name = f"{cat}_{counters[cat]:02d}_r{int(s['video'])}_{float(s['t']):.1f}s.jpg"
        jobs.append((s, v, cat, name))
    # full-res frames: from the local file, or seeking straight into the 1080p stream (one URL per video)
    srcs = {}
    for v in {id(v): v for _, v, _, _ in jobs}.values():
        srcs[v["n"]] = video_src(pdir, v, 1080)

    def one(job):
        s, v, cat, name = job
        src = srcs.get(v["n"])
        return job if src and grab(src, float(s["t"]), out / name) else None

    with ThreadPoolExecutor(6) as ex:
        for job in ex.map(one, jobs):
            if job:
                s, v, cat, name = job
                s["file"] = f"screenshots/{name}"
                files.append(name)
                by_cat.setdefault(cat, []).append(out / name)
    for s in shots["shots"]:
        if s.get("deleted"):
            s.pop("file", None)
    save(pdir / "shots.json", shots)
    save(pdir / "palette.json", {cat: palette_of(fs) for cat, fs in by_cat.items()})
    log(f"Listo: {len(files)} screenshots en screenshots/ y paleta automática por categoría.")


def scene_cuts(video):
    """Cut times from ffmpeg scene detection."""
    r = subprocess.run([FFMPEG, "-hide_banner", *src_in(video), "-vf", "scale=160:-2,select='gt(scene,0.32)',showinfo",
                        "-an", "-f", "null", "-"], capture_output=True, text=True)
    return [round(float(m), 2) for m in re.findall(r"pts_time:([\d.]+)", r.stderr)]


def visual_changes(video, fps=4, threshold=15):
    """Moments where the picture changes a lot (hard cuts AND graphic/blur transitions, cards popping in).
    Blurred 32x18 luma, mean abs difference vs the previous sample; calibrated on @josephswork reels."""
    r = subprocess.run([FFMPEG, "-v", "error", *src_in(video), "-an", "-vf", f"fps={fps}:round=up,scale=32:18,boxblur=1",
                        "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True)
    n = 32 * 18
    frames = [r.stdout[i:i + n] for i in range(0, len(r.stdout) - n + 1, n)]
    out, last = [], -9.0
    for i in range(1, len(frames)):
        d = sum(abs(a - b) for a, b in zip(frames[i], frames[i - 1])) / n
        t = i / fps
        if d > threshold and t - last >= 0.5:
            out.append(round(t, 2))
            last = t
    return out


def step_analyze(pdir):
    """Transcripts (whisper.cpp) + pacing per reference: cuts, shot length, words per minute, hook."""
    proj = load(pdir / "project.json")
    refs = load(pdir / "references.json")
    tdir = pdir / "transcripts"
    tdir.mkdir(exist_ok=True)
    wdir = whisper_dir()
    model = whisper_model(wdir)
    if not wdir or not model:
        raise SystemExit("No encontré whisper.cpp (o su modelo) en esta Mac. Corre el chequeo de instalación "
                         "(python3 skill-creator/py/sc.py doctor) y sigue las instrucciones.")
    log(f"  whisper: {wdir} · modelo {model}")
    env = {**os.environ, "WHISPER_DIR": str(wdir), "SC_FFMPEG": FFMPEG}
    rows = []
    tmp = pdir / ".tmp-audio"
    for v in refs["videos"]:
        n = v["n"]
        local = bool(v.get("file")) and (pdir / v["file"]).exists()
        wj = tdir / f"r{n:02d}.json"
        if not wj.exists():
            audio = pdir / v["file"] if local else None
            if not local:
                # streaming: only the audio track, to a temp file deleted right after whisper
                tmp.mkdir(exist_ok=True)
                cmd = [*YTDLP, *yt_args(v["url"]), "-q", "--no-warnings", "--no-playlist", "-f", "ba[ext=m4a]/ba/b",
                       "-o", str(tmp / f"r{n:02d}.%(ext)s"), v["url"]]
                subprocess.run(cmd, capture_output=True, text=True)
                audio = next(iter(sorted(tmp.glob(f"r{n:02d}.*"))), None)
            if audio:
                r = subprocess.run([NODE, str(APP_DIR / "py" / "transcribe.mjs"), str(audio), str(wj),
                                    "--model", model, "--language", "auto"], capture_output=True, text=True, env=env)
                if r.returncode != 0:
                    log(f"  ✗ r{n:02d} transcripción: {r.stderr.strip()[-300:]}")
            else:
                log(f"  ✗ r{n:02d}: no pude bajar el audio")
            if not local:
                shutil.rmtree(tmp, ignore_errors=True)
        words = load(wj, []) or []
        text = " ".join(w["text"] for w in words).replace(" ,", ",").replace(" .", ".")
        (tdir / f"r{n:02d}.txt").write_text(text + "\n")
        with temp_video(pdir, v, 360, "analyze") as video:
            dur = v.get("duration") or (duration(video) if video else 0)
            cuts = scene_cuts(video) if video else []
            changes = visual_changes(video) if video else []
        shots_len = [b - a for a, b in zip([0.0] + cuts, cuts + [dur]) if b - a > 0.05]
        speech = [w for w in words if w["endMs"] > w["startMs"]]
        talk_s = (speech[-1]["endMs"] - speech[0]["startMs"]) / 1000 if speech else 0
        hook = " ".join(w["text"] for w in words if w["startMs"] < 3000)
        rows.append({
            "video": n, "duration": round(dur, 2), "words": len(words),
            "wpm": round(len(words) / (talk_s / 60), 1) if talk_s > 5 else None,
            "cuts": len(cuts), "cutsPerMin": round(len(cuts) / (dur / 60), 1) if dur else None,
            "avgShot": round(sum(shots_len) / len(shots_len), 2) if shots_len else None,
            "changes": len(changes), "changesPerMin": round(len(changes) / (dur / 60), 1) if dur else None,
            "firstCut": cuts[0] if cuts else None, "firstChange": changes[0] if changes else None, "hook3s": hook,
            "firstWordAt": round(words[0]["startMs"] / 1000, 2) if words else None,
            "cutTimes": cuts, "changeTimes": changes,
        })
        log(f"  ✓ r{n:02d}: {len(words)} palabras, {len(cuts)} cortes, {len(changes)} cambios visuales, "
            f"toma promedio {rows[-1]['avgShot']} s")
    def avg(key):
        vals = [r[key] for r in rows if r.get(key) is not None]
        return round(sum(vals) / len(vals), 2) if vals else None
    summary = {k: avg(k) for k in ("duration", "words", "wpm", "cutsPerMin", "changesPerMin", "avgShot", "firstWordAt", "firstChange")}
    save(pdir / "pacing.json", {"format": proj.get("format", "short"), "summary": summary, "videos": rows})
    log(f"Listo: promedio {summary['duration']} s, {summary['words']} palabras, {summary['wpm']} palabras/min, "
        f"{summary['cutsPerMin']} cortes/min, {summary['changesPerMin']} cambios visuales/min, toma {summary['avgShot']} s.")


def step_doctor(_pdir=None):
    """What this Mac has. Printed as JSON for the app's install check."""
    wdir = whisper_dir()
    checks = []

    def add(key, label, ok, detail, fix, needed_for):
        checks.append({"key": key, "label": label, "ok": bool(ok), "detail": detail, "fix": fix, "neededFor": needed_for})

    v = sys.version_info
    add("python", "Python 3.9+", v >= (3, 9), f"{sys.executable} ({v.major}.{v.minor})",
        "Instala Python 3.12 desde python.org", "todo")
    add("pillow", "Pillow (imágenes)", Image is not None, "ok" if Image else f"falta ({PIL_ERROR[:700]})",
        f"{sys.executable} -m pip install --user pillow", "todo")
    try:
        import numpy  # noqa: F401
        has_np = True
    except ImportError:
        has_np = False
    add("numpy", "NumPy (CINEMATIC COLOR)", has_np, "ok" if has_np else "falta",
        f"{sys.executable} -m pip install --user numpy", "colorizar en el EDITOR")
    yt = ytdlp_cmd()
    add("ytdlp", "yt-dlp (descargas)", yt, " ".join(yt) if yt else "falta",
        f"{sys.executable} -m pip install --user -U yt-dlp", "buscar y descargar videos")
    ff = find_tool("ffmpeg", "SC_FFMPEG")
    add("ffmpeg", "ffmpeg (frames y audio)", ff, ff or "falta",
        "brew install ffmpeg  (o baja el binario de evermeet.cx y ponlo en ~/.local/bin)", "todo")
    nd = find_tool("node", "SC_NODE")
    add("node", "Node.js", nd, nd or "falta", "Instala Node 20+ desde nodejs.org", "transcribir")
    add("whisper", "whisper.cpp", wdir, str(wdir) if wdir else "falta",
        "git clone https://github.com/ggml-org/whisper.cpp ~/whisper.cpp && cd ~/whisper.cpp && "
        "cmake -B build && cmake --build build -j --config Release", "transcribir (estructura de guion)")
    m = whisper_model(wdir)
    add("model", "Modelo de whisper", m, m or "falta",
        "cd ~/whisper.cpp && sh ./models/download-ggml-model.sh large-v3-turbo", "transcribir (estructura de guion)")
    print(json.dumps({"ok": all(c["ok"] for c in checks), "checks": checks}, ensure_ascii=False))


STEPS = {"scan": step_scan, "previews": step_previews, "download": step_download,
         "frames": step_frames, "apply": step_apply, "analyze": step_analyze}

if __name__ == "__main__" and len(sys.argv) >= 2 and sys.argv[1] == "doctor":
    step_doctor()
    sys.exit(0)

if __name__ == "__main__":
    step, pdir = sys.argv[1], Path(sys.argv[2]).resolve()
    # the server clears the .done markers before a run; don't touch them here, so a manual
    # run never makes the server's auto-runner start the same step a second time
    STEPS[step](pdir)
    (pdir / f"{step}.done").write_text(time.strftime("%Y-%m-%dT%H:%M:%S"))
