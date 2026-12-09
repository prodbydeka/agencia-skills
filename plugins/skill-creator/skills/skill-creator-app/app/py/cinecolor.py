#!/usr/bin/env python3
"""CINEMATIC COLOR · film-emulation grade for the EDITOR (Log or Rec709 footage).

How the look is built (our own model, cinelook.py; no third-party files are needed at runtime):
  1. Camera   public log curve + gamut of the camera -> scene linear, plus our per-camera calibration
  2. Pre      camera "EXP" and "WB" per clip, in stops (auto exposure; mids pulled toward the house warmth)
  3. Look     film model per stock (250D / 500T / 160T): log matrix, per-channel film curves, saturation
              by luminance, chroma roll-off and hue vectors. Fitted once (color/lab, local only) to the
              CinePrint35-style emulation plus the finish learned from COLOR REFERENCE
  4. Texture  halation around highlights and fine film grain (35mm or 16mm), in ffmpeg

Data:  color/cinematic.json   "model" (look per stock), "cameras" (calibration), "finish" (targets)
       color/lab/             fitting scripts and Resolve bakes, LAB ONLY, never shipped

CLI:
  cinecolor.py detect <video>                       -> camera/log guess as JSON
  cinecolor.py grade <video> <out.mp4> [--cam auto] [--stock auto] [--grain 35mm] [--long 1920]
  cinecolor.py still <video> <t> <out.png> [...]    -> one graded frame (for checks)
  (lab) cinecolor.py pack <lut_dir> / fit <log_frames> <ref_frames>, color/lab/fit_model.py, fit_cameras.py
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cinelook  # noqa: E402

HERE = Path(__file__).resolve().parent
APP_DIR = HERE.parent
COLOR_DIR = APP_DIR / "color"
LUTS = COLOR_DIR / "lab" / "luts.npz"  # LAB ONLY (CinePrint35 bakes, local), the app uses the model
PARAMS = COLOR_DIR / "cinematic.json"

try:
    sys.path.insert(0, str(HERE))
    import sc  # noqa: E402
    FFMPEG = sc.FFMPEG
except Exception:  # standalone use
    FFMPEG = "ffmpeg"

# key: (label, log code-value change per stop of exposure)
CAMS = {
    "applelog": ("Apple Log", 0.0855),
    "slog3": ("Sony S-Log3", 0.077),
    "dlog": ("DJI D-Log", 0.075),
    "vlog": ("Panasonic V-Log", 0.073),
    "clog3": ("Canon C-Log3", 0.09),
    "clog2": ("Canon C-Log2", 0.064),
    "clog": ("Canon C-Log", 0.10),
    "flog": ("Fujifilm F-Log", 0.10),
    "flog2": ("Fujifilm F-Log2", 0.074),
    "logc3": ("Arri LogC3", 0.074),
    "bmdfilm5": ("Blackmagic Film Gen5", 0.06),
    "rec709": ("Rec709 (no log)", 0.10),
}
STOCKS = {"250D": "Kodak 250D · día", "500T": "Kodak 500T · noche / tungsteno", "160T": "Fuji Eterna 160T · suave"}
GRAINS = {"35mm": 3.0, "16mm": 6.0, "none": 0.0}

DEFAULT_FINISH = {
    "curve_x": [0.0, 0.08, 0.2, 0.4, 0.65, 0.85, 1.0],
    "curve_y": [0.0, 0.08, 0.2, 0.4, 0.65, 0.85, 1.0],
    "warm_mid": 0.0, "warm_hi": 0.0, "green_mid": 0.0, "sat": 1.0, "exposure_target": 0.40,
    "halation": 0.12,
}


# ---------------- LUT helpers ----------------
def read_cube(path):
    n, rows = 0, []
    for line in open(path):
        s = line.split()
        if not s:
            continue
        if s[0] == "LUT_3D_SIZE":
            n = int(s[1])
        elif len(s) == 3 and re.match(r"^[-\d.eE+]+$", s[0]):
            rows.append([float(v) for v in s])
    a = np.array(rows, np.float32)
    return a.reshape(n, n, n, 3)  # [b][g][r]


def write_cube(path, lut, title="CINEMATIC COLOR"):
    n = lut.shape[0]
    with open(path, "w") as f:
        f.write(f'TITLE "{title}"\nLUT_3D_SIZE {n}\n')
        np.savetxt(f, lut.reshape(-1, 3), fmt="%.6f")


def sample(lut, rgb):
    """Trilinear lookup. lut [b][g][r][3], rgb (..., 3) in 0..1."""
    n = lut.shape[0]
    x = np.clip(rgb, 0, 1) * (n - 1)
    i = np.minimum(np.floor(x).astype(np.int32), n - 2)
    f = x - i
    r0, g0, b0 = i[..., 0], i[..., 1], i[..., 2]
    fr, fg, fb = f[..., 0:1], f[..., 1:2], f[..., 2:3]
    out = 0
    for db, wb in ((0, 1 - fb), (1, fb)):
        for dg, wg in ((0, 1 - fg), (1, fg)):
            for dr, wr in ((0, 1 - fr), (1, fr)):
                out = out + lut[b0 + db, g0 + dg, r0 + dr] * (wb * wg * wr)
    return out


def grid(n):
    v = np.linspace(0, 1, n, dtype=np.float32)
    b, g, r = np.meshgrid(v, v, v, indexing="ij")
    return np.stack([r, g, b], -1)


_lut_cache = {}


def film_lut(cam, stock):
    key = f"{cam}_{stock}"
    if key not in _lut_cache:
        if not LUTS.exists():
            raise SystemExit("Faltan los LUTs de CINEMATIC COLOR (skill-creator/color/luts.npz).")
        z = np.load(LUTS)
        if key not in z:
            raise SystemExit(f"No hay LUT para {key}")
        _lut_cache[key] = z[key].astype(np.float32)
    return _lut_cache[key]


def load_params():
    p = dict(DEFAULT_FINISH)
    if PARAMS.exists():
        p.update(json.loads(PARAMS.read_text()).get("finish", {}))
    return p


# ---------------- the grade (numpy) ----------------
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)


def monotone_curve(xs, ys):
    xs, ys = np.asarray(xs, np.float64), np.maximum.accumulate(np.asarray(ys, np.float64))
    d = np.diff(ys) / np.diff(xs)
    m = np.zeros_like(ys)
    m[1:-1] = np.where(d[:-1] * d[1:] > 0, 2 / (1 / np.maximum(d[:-1], 1e-6) + 1 / np.maximum(d[1:], 1e-6)), 0)
    m[0], m[-1] = d[0], d[-1]

    def f(x):
        x = np.clip(x, 0, 1)
        k = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
        h = xs[k + 1] - xs[k]
        t = (x - xs[k]) / h
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h * m[k]
                + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h * m[k + 1])
    return f


def finish(rgb, p):
    c = monotone_curve(p["curve_x"], p["curve_y"])
    out = c(rgb).astype(np.float32)
    y = out @ LUMA
    mid = np.exp(-((y - 0.45) / 0.22) ** 2)[..., None]
    hi = np.clip((y - 0.6) / 0.35, 0, 1)[..., None]
    warm = np.array([1, 0, -1], np.float32)
    out = out + warm * (p["warm_mid"] * mid + p["warm_hi"] * hi) + np.array([0, 1, 0], np.float32) * p["green_mid"] * mid
    y2 = (out @ LUMA)[..., None]
    out = y2 + (out - y2) * p["sat"]
    return np.clip(out, 0, 1)


def reference_pixels(rgb, cam, stock, pre, p):
    """LAB ONLY: the Resolve-baked chain the model was fitted to (needs color/luts.npz, never shipped)."""
    x = rgb + np.array(pre, np.float32)
    return finish(sample(film_lut(cam, stock), x), p)


_model = None


def model():
    global _model
    if _model is None:
        j = json.loads(PARAMS.read_text()) if PARAMS.exists() else {}
        if "model" not in j:
            raise SystemExit("Falta el modelo de CINEMATIC COLOR (skill-creator/color/cinematic.json).")
        _model = j
    return _model


def grade_pixels(rgb, cam, stock, pre):
    """Our look. pre = exposure / white balance in stops per channel (R, G, B), applied in scene linear."""
    m = model()
    return cinelook.grade(rgb, cam, m["model"][stock], gains=2.0 ** np.asarray(pre, np.float64),
                          prof=m.get("cameras", {}).get(cam))


def build_lut(cam, stock, pre, n=33):
    return grade_pixels(grid(n), cam, stock, pre).astype(np.float32)


# ---------------- per-clip analysis ----------------
def ff_info(path):
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path)], capture_output=True, text=True)
    return r.stderr


def matrix_of(info):
    v = re.search(r"Video:.*?\((tv|pc)?,?\s*([a-z0-9]+)(?:/[^,)]*)?", info)
    rng = "pc" if re.search(r"\(pc[,)]|yuvj", info) else "tv"
    mat = "bt2020" if "bt2020" in info else ("bt601" if "bt470bg" in info or "smpte170m" in info else "bt709")
    return mat, rng


def frames(path, n=6, width=480, info=None):
    """n evenly spaced frames as float RGB (decoded like Resolve: matrix from the tag, full range)."""
    info = info or ff_info(path)
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", info)
    dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else 1
    mat, rng = matrix_of(info)
    out = []
    for k in range(n):
        t = dur * (k + 0.5) / n
        r = subprocess.run([FFMPEG, "-v", "error", "-ss", f"{t:.2f}", "-i", str(path), "-frames:v", "1", "-vf",
                            f"scale={width}:-2:in_color_matrix={mat}:in_range={rng}:out_range=pc,format=rgb48le",
                            "-f", "rawvideo", "-"], capture_output=True)
        if r.returncode or not r.stdout:
            continue
        a = np.frombuffer(r.stdout, np.uint16).astype(np.float32) / 65535
        h = a.size // (width * 3)
        out.append(a[: h * width * 3].reshape(h, width, 3))
    return out


def detect(path):
    info = ff_info(path)
    low = info.lower()
    fr = frames(path, 3, 320, info)
    if fr:
        a = np.concatenate([f.reshape(-1, 3) for f in fr])
        y = a @ LUMA
        p1, p99 = float(np.percentile(y, 1)), float(np.percentile(y, 99))
        sat = float(np.mean(a.max(1) - a.min(1)))
    else:
        p1, p99, sat = 0, 1, 0.2
    flat = p1 > 0.09 and p99 < 0.86 and sat < 0.12
    cam, why = "rec709", "contraste normal (no es Log)"
    xml = None
    for cand in (Path(path).with_name(Path(path).stem + "M01.XML"), Path(path).with_suffix(".XML")):
        if cand.exists():
            xml = cand.read_text(errors="ignore").lower()
    if xml and "s-log3" in xml:
        cam, why = "slog3", "metadatos Sony S-Log3"
    elif "apple log" in low or "applelog" in low:
        cam, why = "applelog", "metadatos Apple Log"
    elif ("blackmagic-design" in low or "com.apple.proapps" in low or "iphone" in low or "com.apple.quicktime" in low) \
            and (flat or "bt2020nc/unknown/unknown" in low):
        cam, why = "applelog", "iPhone con imagen plana (Apple Log)"
    elif (flat or "bt2020nc/unknown/unknown" in low) and ("dji" in low):
        cam, why = "dlog", "DJI con imagen plana (D-Log)"
    elif flat and ("sony" in low or "xavc" in low):
        cam, why = "slog3", "Sony con imagen plana (S-Log3)"
    elif flat and ("panasonic" in low or "lumix" in low):
        cam, why = "vlog", "Panasonic con imagen plana (V-Log)"
    elif flat and "canon" in low:
        cam, why = "clog3", "Canon con imagen plana (C-Log3)"
    elif flat and "fujifilm" in low:
        cam, why = "flog2", "Fujifilm con imagen plana (F-Log2)"
    elif flat:
        cam, why = "applelog", "imagen plana sin marca de cámara: se trata como Log genérico"
    kelvin = re.search(r"whitebalancekelvin\s*:\s*(\d+)", low)
    return {"cam": cam, "label": CAMS[cam][0], "why": why, "log": cam != "rec709",
            "kelvin": int(kelvin.group(1)) if kelvin else None, "p1": round(p1, 3), "p99": round(p99, 3)}


def auto_stock(det, frs):
    if det.get("kelvin"):
        return "500T" if det["kelvin"] < 4300 else "250D"
    if frs:
        y = np.concatenate([f.reshape(-1, 3) for f in frs]) @ LUMA
        if np.median(y) < (0.22 if det["log"] else 0.12):
            return "500T"  # dark / night scenes
    return "250D"


def auto_pre(frs, cam, stock):
    """Camera EXP + WB, in stops: lands the clip at the house exposure with a half-neutral base (the look adds the warmth)."""
    if not frs:
        return [0.0, 0.0, 0.0]
    a = np.concatenate([f[::2, ::2].reshape(-1, 3) for f in frs]).astype(np.float64)
    target = load_params().get("exposure_target", 0.40)

    def med(e):
        return float(np.median(grade_pixels(a, cam, stock, [e, e, e]) @ LUMA))
    lo, hi = -1.0, 1.0
    if med(lo) > target:
        e = lo
    elif med(hi) < target:
        e = hi
    else:
        for _ in range(16):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if med(mid) < target else (lo, mid)
        e = (lo + hi) / 2
    # Respect the shot: correct 70 % of the way, and brighten dark / night scenes at most half a stop.
    e = min(e * 0.7, 0.5)
    # WB: pull the mid-tones half-way to the house signature measured in COLOR REFERENCE (warm golden mids)
    house = np.array(load_params().get("house_mid", [0.052, 0.006, -0.062]))
    pre = np.array([e, e, e])
    for _ in range(4):
        o = grade_pixels(a, cam, stock, pre)
        y = o @ LUMA
        m = (y > 0.35) & (y < 0.6)
        if m.sum() < 300:
            break
        c = o[m].mean(0)
        d = (c - c.mean()) - house
        pre[0] = np.clip(pre[0] - 0.5 * d[0] / 0.2, e - 0.5, e + 0.5)
        pre[2] = np.clip(pre[2] - 0.5 * d[2] / 0.2, e - 0.5, e + 0.5)
    return [round(float(v), 4) for v in pre]


def plan_clip(path, cam="auto", stock="auto", out_lut=None):
    info = ff_info(path)
    det = detect(path)
    cam = det["cam"] if cam in (None, "", "auto") else cam
    frs = frames(path, 6, 480, info)
    if stock in (None, "", "auto"):
        stock = auto_stock(dict(det, log=cam != "rec709"), frs)
    pre = auto_pre(frs, cam, stock)
    res = {"cam": cam, "camLabel": CAMS[cam][0], "stock": stock, "pre": pre, "detected": det}
    if out_lut:
        write_cube(out_lut, build_lut(cam, stock, pre))
        res["lut"] = str(out_lut)
    return res


def vf_chain(lut_path, info, long_side=1920, grain="35mm", halation=None, fps=30):
    p = load_params()
    hal = p.get("halation", 0.12) if halation is None else halation
    mat, rng = matrix_of(info)
    lut = str(lut_path).replace("\\", "/").replace(":", "\\:").replace("'", "\\'")
    scale = (f"scale='if(gt(iw,ih),min({long_side},iw),-2)':'if(gt(iw,ih),-2,min({long_side},ih))'"
             f":in_color_matrix={mat}:in_range={rng}:out_range=pc")
    s = f"fps={fps},{scale},format=gbrp16le,lut3d=file='{lut}':interp=tetrahedral"
    if hal > 0:
        sig = max(4, round(long_side * 0.006))
        s += (f",split[hb][hh];[hh]colorlevels=rimin=0.72:gimin=0.72:bimin=0.72,gblur=sigma={sig},"
              f"colorchannelmixer=rr=1:gg=0.38:bb=0.16[hl];[hb][hl]blend=all_mode=screen:all_opacity={hal}")
    s += ",scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1"
    g = GRAINS.get(grain, 0)
    if g:
        s += f",noise=c0s={g:g}:c0f=t"
    return s


# ---------------- fitting the house finish ----------------
def stats(rgb):
    y = rgb @ LUMA
    sat = rgb.max(-1) - rgb.min(-1)

    def band(m):
        if m.sum() < 200:
            return np.zeros(3)
        c = rgb[m].mean(0)
        return c - c.mean()
    q = np.percentile(y, [1, 5, 50, 95, 99.5])
    mm = (y > 0.3) & (y < 0.7)
    return np.concatenate([q, [sat.mean(), sat[mm].mean() if mm.sum() else sat.mean()],
                           band(y < 0.15), band((y > 0.35) & (y < 0.6)), band(y > 0.75)])


W = np.array([5, 5, 4, 4, 3, 3, 3, 2, 2, 2, 6, 6, 6, 3, 3, 3], np.float64)


def load_png_dir(d, width=240):
    import cv2
    out = []
    for f in sorted(Path(d).glob("*.png")):
        im = cv2.imread(str(f), cv2.IMREAD_UNCHANGED)
        scale = 65535 if im.dtype == np.uint16 else 255
        im = cv2.resize(im, (width, max(1, round(im.shape[0] * width / im.shape[1]))), interpolation=cv2.INTER_AREA)
        a = im[..., :3][..., ::-1].astype(np.float32) / scale
        h = a.shape[0]
        out.append(a[int(h * .05): int(h * .95)])
    return out


def fit(log_dir, ref_dir, cam="applelog"):
    from scipy.optimize import minimize
    refs = load_png_dir(ref_dir)
    target = np.median([stats(r) for r in refs], axis=0)
    logs = [f.astype(np.float32) for f in load_png_dir(log_dir, 120)]
    results = {}
    for stock in STOCKS:
        lut = film_lut(cam, stock)
        base = dict(DEFAULT_FINISH)
        pres = [[0.0, 0.0, 0.0] for f in logs]
        films = [sample(lut, f + np.array(pr, np.float32)) for f, pr in zip(logs, pres)]
        xs = base["curve_x"]

        def unpack(v):
            ys = [0.0] + list(np.clip(np.cumsum(np.abs(v[:6])), 0, 1))
            return dict(base, curve_y=ys, warm_mid=v[6], warm_hi=v[7], green_mid=v[8], sat=v[9])

        def loss(v):
            p = unpack(v)
            st = np.median([stats(finish(f, p)) for f in films], axis=0)
            return float(np.sum(W * (st - target) ** 2)) * 100

        v0 = np.array(list(np.diff(xs)) + [0.0, 0.0, 0.0, 1.0])
        r = minimize(loss, v0, method="Powell", options={"maxiter": 1500, "xtol": 2e-3, "ftol": 1e-4})
        p = unpack(r.x)
        st = np.median([stats(finish(f, p)) for f in films], axis=0)
        results[stock] = {"loss": round(float(r.fun), 4), "finish": {k: (list(map(float, p[k])) if isinstance(p[k], list) else float(p[k]))
                                                         for k in ("curve_x", "curve_y", "warm_mid", "warm_hi", "green_mid", "sat")},
                          "stats": [round(float(s), 4) for s in st]}
        print(stock, results[stock]["loss"], file=sys.stderr)
    return {"target": [round(float(s), 4) for s in target], "byStock": results}


# ---------------- CLI ----------------
def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return
    cmd = argv[1]
    opts = {a.split("=")[0][2:]: (a.split("=", 1)[1] if "=" in a else argv[argv.index(a) + 1])
            for a in argv if a.startswith("--")}
    if cmd == "detect":
        print(json.dumps(detect(argv[2]), ensure_ascii=False))
    elif cmd == "pack":
        d = Path(argv[2])
        arrs = {}
        for f in sorted(d.glob("*.cube")):
            if "_" not in f.stem or f.stem.count("_") != 1:
                continue
            lut = read_cube(f)
            if lut.shape[0] != 33:
                idx = np.round(np.linspace(0, lut.shape[0] - 1, 33)).astype(int)
                lut = lut[np.ix_(idx, idx, idx)] if (lut.shape[0] - 1) % 32 == 0 else lut
            arrs[f.stem] = lut.astype(np.float16)
        COLOR_DIR.mkdir(exist_ok=True)
        np.savez_compressed(LUTS, **arrs)
        print(f"{len(arrs)} LUTs -> {LUTS}")
    elif cmd == "fit":
        res = fit(argv[2], argv[3], opts.get("cam", "applelog"))
        print(json.dumps(res, indent=1))
    elif cmd in ("grade", "still"):
        src = argv[2]
        cam, stock = opts.get("cam", "auto"), opts.get("stock", "auto")
        out = Path(argv[4] if cmd == "still" else argv[3])
        lut_path = out.with_suffix(".cube")
        plan = plan_clip(src, cam, stock, lut_path)
        info = ff_info(src)
        vf = vf_chain(lut_path, info, int(opts.get("long", 1920)), opts.get("grain", "35mm"))
        if cmd == "still":
            subprocess.run([FFMPEG, "-y", "-v", "error", "-ss", argv[3], "-i", src, "-frames:v", "1",
                            "-filter_complex", vf.replace("fps=30,", ""), str(out)], check=True)
        else:
            subprocess.run([FFMPEG, "-y", "-v", "error", "-i", src, "-filter_complex", vf, "-c:v", "libx264", "-preset",
                            "veryfast", "-crf", "18", "-c:a", "aac", "-b:a", "192k", str(out)], check=True)
        print(json.dumps(plan, ensure_ascii=False))
    else:
        print(__doc__)


if __name__ == "__main__":
    main(sys.argv)
