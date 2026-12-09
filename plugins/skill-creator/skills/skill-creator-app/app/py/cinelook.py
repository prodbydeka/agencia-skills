#!/usr/bin/env python3
"""CINEMATIC COLOR · our own film-look model (no third-party LUTs).

  camera code values --(public log curve + gamut)--> scene linear, Rec.2020 primaries
    --(exposure / white balance gains)-->
    --(log encode, 3x3 "subtractive" matrix + offsets in log)-->
    --(per-channel film tone curves: toe, shoulder, split toning, contrast) --> display Rec.709 gamma 2.4
    --(saturation by luminance, chroma roll-off, six hue vectors)--> final

The parameters for each film stock (250D day, 500T night, 160T soft) live in color/cinematic.json "model".
They were fitted to the house look (film emulation + the finish learned from COLOR REFERENCE).
"""
import numpy as np

D65 = (0.3127, 0.3290)
PRIMARIES = {
    "rec709": ((0.640, 0.330), (0.300, 0.600), (0.150, 0.060)),
    "rec2020": ((0.708, 0.292), (0.170, 0.797), (0.131, 0.046)),
    "sgamut3cine": ((0.766, 0.275), (0.225, 0.800), (0.089, -0.087)),
    "dgamut": ((0.71, 0.31), (0.21, 0.88), (0.09, -0.08)),
    "vgamut": ((0.730, 0.280), (0.165, 0.840), (0.100, -0.030)),
    "awg3": ((0.6840, 0.3130), (0.2210, 0.8480), (0.0861, -0.1020)),
    "cinemagamut": ((0.74, 0.27), (0.17, 1.14), (0.08, -0.10)),
    "bmdwg5": ((0.7177, 0.3171), (0.2280, 0.8616), (0.1006, -0.0820)),
}


def npm(prim, white=D65):
    xy = np.array(prim, np.float64)
    XYZ = np.stack([xy[:, 0] / xy[:, 1], np.ones(3), (1 - xy[:, 0] - xy[:, 1]) / xy[:, 1]])
    W = np.array([white[0] / white[1], 1, (1 - white[0] - white[1]) / white[1]])
    S = np.linalg.solve(XYZ, W)
    return XYZ * S


def to_2020(gamut):
    return np.linalg.inv(npm(PRIMARIES["rec2020"])) @ npm(PRIMARIES[gamut])


# ---------------- public camera log curves (code value 0..1 -> scene linear, 0.18 = mid grey) ----------------
def d_applelog(y):
    R0, Rt, c, b, g, d = -0.05641088, 0.01, 47.28711236, 0.00964052, 0.08550479, 0.69336945
    Pt = c * (Rt - R0) ** 2
    return np.where(y >= Pt, 2 ** ((y - d) / g) - b, np.where(y > 0, np.sqrt(np.maximum(y, 0) / c) + R0, R0))


def d_slog3(y):
    return np.where(y >= 171.2102946929 / 1023, 10 ** ((y * 1023 - 420) / 261.5) * 0.19 - 0.01,
                    (y * 1023 - 95) * 0.01125 / (171.2102946929 - 95))


def d_dlog(y):
    return np.where(y <= 0.14, (y - 0.0929) / 6.025, (10 ** (3.89616 * y - 2.27752) - 0.0108) / 0.9892)


def d_vlog(y):
    return np.where(y < 0.181, (y - 0.125) / 5.6, 10 ** ((y - 0.598206) / 0.241514) - 0.00873)


def d_logc3(y):
    cut, a, b, c, d, e, f = 0.010591, 5.555556, 0.052272, 0.247190, 0.385537, 5.367655, 0.092809
    return np.where(y > e * cut + f, (10 ** ((y - d) / c) - b) / a, (y - f) / e)


def d_clog3(y):
    x = np.where(y < 0.097465473, -(10 ** ((0.12783901 - y) / 0.36726845) - 1) / 14.98325,
                 np.where(y <= 0.15277891, (y - 0.12512219) / 1.9754798,
                          (10 ** ((y - 0.12240537) / 0.36726845) - 1) / 14.98325))
    return x * 0.9


def d_clog2(y):
    x = np.where(y < 0.035388128, -(10 ** ((0.035388128 - y) / 0.281863093) - 1) / 87.09937546,
                 (10 ** ((y - 0.035388128) / 0.281863093) - 1) / 87.09937546)
    return x * 0.9


def d_clog(y):
    x = np.where(y < 0.0730597, -(10 ** ((0.0730597 - y) / 0.529136) - 1) / 10.1596,
                 (10 ** ((y - 0.0730597) / 0.529136) - 1) / 10.1596)
    return x * 0.9


def _fuji(y, a, b, c, d, e, f, cut2):
    return np.where(y >= cut2, (10 ** ((y - d) / c) - b) / a, (y - f) / e)


def d_flog(y):
    return _fuji(y, 0.555556, 0.009468, 0.344676, 0.790453, 8.735631, 0.092864, 0.100537775223865)


def d_flog2(y):
    return _fuji(y, 5.555556, 0.064829, 0.245281, 0.384316, 8.799461, 0.092864, 0.100686685370811)


def d_bmdfilm5(y):
    A, B, C, D, E = 0.08692876065491224, 0.005494072432257808, 0.5300133392291939, 8.283605932402494, 0.09246575342465753
    return np.where(y < D * 0.005 + E, (y - E) / D, np.exp((y - C) / A) - B)


def d_rec709(y):
    # display-referred footage: undo BT.1886 and place mid grey (code ~0.42) at 0.18
    return np.power(np.clip(y, 0, 1), 2.4) * (0.18 / 0.42 ** 2.4)


CAMERAS = {  # key: (decode, gamut)
    "applelog": (d_applelog, "rec2020"), "slog3": (d_slog3, "sgamut3cine"), "dlog": (d_dlog, "dgamut"),
    "vlog": (d_vlog, "vgamut"), "logc3": (d_logc3, "awg3"), "clog3": (d_clog3, "cinemagamut"),
    "clog2": (d_clog2, "cinemagamut"), "clog": (d_clog, "rec709"), "flog": (d_flog, "rec2020"),
    "flog2": (d_flog2, "rec2020"), "bmdfilm5": (d_bmdfilm5, "bmdwg5"), "rec709": (d_rec709, "rec709"),
}


def to_linear(rgb, cam):
    dec, gam = CAMERAS[cam]
    lin = dec(np.asarray(rgb, np.float64))
    return lin @ to_2020(gam).T


# ---------------- the look ----------------
LUMA709 = np.array([0.2126, 0.7152, 0.0722])
KNOTS = np.linspace(0, 1, 9)  # in log space t
N_CURVE = len(KNOTS)


def log_t(lin):
    # our own working log: 0 = -8 stops, 1 = +6 stops around mid grey (0.18 -> 0.571)
    s = np.log2(np.maximum(lin, 0) / 0.18 + 2 ** -10)
    return np.clip((s + 8) / 14, 0, 1)


def spline(xs, ys):
    """Monotone cubic (Fritsch-Carlson) evaluated with numpy; ys must be non-decreasing."""
    d = np.diff(ys) / np.diff(xs)
    m = np.empty_like(ys)
    m[1:-1] = np.where(d[:-1] * d[1:] > 0, 2 / (1 / np.maximum(d[:-1], 1e-9) + 1 / np.maximum(d[1:], 1e-9)), 0)
    m[0], m[-1] = d[0], d[-1]

    def f(x):
        x = np.clip(x, xs[0], xs[-1])
        k = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
        h = xs[k + 1] - xs[k]
        t = (x - xs[k]) / h
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h * m[k]
                + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h * m[k + 1])
    return f


N_PARAMS = 6 + 3 + 3 * N_CURVE + 3 + 1 + 12


def unpack(v):
    v = np.asarray(v, np.float64)
    i = 0
    off = v[i:i + 6]; i += 6
    M = np.array([[1 - off[0] - off[1], off[0], off[1]],
                  [off[2], 1 - off[2] - off[3], off[3]],
                  [off[4], off[5], 1 - off[4] - off[5]]])
    shift = v[i:i + 3]; i += 3
    curves = []
    for _ in range(3):
        inc = np.abs(v[i:i + N_CURVE]); i += N_CURVE
        curves.append(np.cumsum(inc) - inc[0] + inc[0])  # first value = start level (>=0)
    sat = v[i:i + 3]; i += 3          # base, shadows, highlights
    roll = v[i]; i += 1               # chroma roll-off
    hues = v[i:i + 12].reshape(6, 2)  # per hue sector: hue shift (rad), sat scale
    return M, shift, curves, sat, roll, hues


def init_params():
    v = np.zeros(N_PARAMS)
    i = 9
    for _ in range(3):  # identity-ish: display ~ gamma of log
        ys = np.clip((KNOTS - 0.25) / 0.6, 0, 1) ** 1.2
        inc = np.diff(np.concatenate([[0], ys]))
        inc[0] = max(ys[0], 1e-3)
        v[i:i + N_CURVE] = np.maximum(inc, 1e-3); i += N_CURVE
    v[i:i + 3] = [1.0, 0.0, 0.0]
    return v


SECTORS = np.deg2rad([0, 60, 120, 180, 240, 300])  # R, Y, G, C, B, M in the opponent plane


def apply_look(lin2020, v, gains=(1.0, 1.0, 1.0)):
    M, shift, curves, sat, roll, hues = unpack(v)
    lin = lin2020 * np.asarray(gains)
    t = log_t(lin)
    t = (t - 0.571) @ M.T + 0.571 + shift
    out = np.stack([spline(KNOTS, c)(t[..., k]) for k, c in enumerate(curves)], -1)
    # saturation by luminance + chroma roll-off + hue vectors, in a simple opponent space (display values)
    y = out @ LUMA709
    a = out[..., 0] - out[..., 1]
    b = (out[..., 0] + out[..., 1]) / 2 - out[..., 2]
    chroma = np.hypot(a, b)
    ang = np.arctan2(b, a)
    w = np.exp(np.cos(ang[..., None] - SECTORS) * 4 - 4)
    w = w / (w.sum(-1, keepdims=True) + 1e-9)
    dh = (w * hues[:, 0]).sum(-1)
    ds = 1 + (w * hues[:, 1]).sum(-1)
    sh = np.clip(1 - y / 0.35, 0, 1)
    hi = np.clip((y - 0.6) / 0.4, 0, 1)
    s = (sat[0] + sat[1] * sh + sat[2] * hi) * ds
    c2 = chroma * s / (1 + abs(roll) * chroma * s)
    ang2 = ang + dh
    a2, b2 = c2 * np.cos(ang2), c2 * np.sin(ang2)
    # rebuild RGB keeping luma: r-g = a, (r+g)/2 - b_ = b
    # solve r, g, bl from y, a, b
    # r = g + a ; b_ = (r+g)/2 - b  -> express with g
    # y = .2126 r + .7152 g + .0722 bl
    g = (y - 0.2126 * a2 - 0.0722 * (a2 / 2 - b2)) / (0.2126 + 0.7152 + 0.0722)
    r = g + a2
    bl = g + a2 / 2 - b2
    return np.clip(np.stack([r, g, bl], -1), 0, 1)


def profile_matrix(prof):
    """Per-camera calibration (ours): 3 gains in stops + 6 off-diagonal terms, applied in linear."""
    if prof is None or len(prof) == 0:
        return np.eye(3)
    g, o = np.asarray(prof[:3]), np.asarray(prof[3:9])
    M = np.array([[1 - o[0] - o[1], o[0], o[1]], [o[2], 1 - o[2] - o[3], o[3]], [o[4], o[5], 1 - o[4] - o[5]]])
    return np.diag(2.0 ** g) @ M


def grade(code_values, cam, v, gains=(1.0, 1.0, 1.0), prof=None):
    lin = to_linear(code_values, cam) @ profile_matrix(prof).T
    return apply_look(lin, v, gains)
