#!/usr/bin/env python3
"""Every-frame strip of a time range for measuring animation durations.
Usage: python3 -I frame_strip.py <video> <t0> <t1> <out.jpg> [cols=8] [crop=y0:y1 as fraction]"""
import sys, cv2, numpy as np
v, t0, t1, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
cols = int(sys.argv[5]) if len(sys.argv) > 5 else 8
crop = sys.argv[6] if len(sys.argv) > 6 else None
cap = cv2.VideoCapture(v); fps = cap.get(cv2.CAP_PROP_FPS)
cap.set(cv2.CAP_PROP_POS_FRAMES, int(round(t0 * fps)))
f0 = int(round(t0 * fps)); f1 = int(round(t1 * fps)); th = []
for f in range(f0, f1 + 1):
    ok, fr = cap.read()
    if not ok: break
    if crop:
        a, b = map(float, crop.split(":")); h = fr.shape[0]; fr = fr[int(a*h):int(b*h)]
    w = 160; hh = int(fr.shape[0] * w / fr.shape[1])
    s = cv2.resize(fr, (w, hh), interpolation=cv2.INTER_AREA)
    cv2.rectangle(s, (0, 0), (72, 16), (0, 0, 0), -1)
    cv2.putText(s, f"{f/fps:.3f}", (2, 12), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 255), 1)
    th.append(s)
rows = (len(th) + cols - 1) // cols; H, W = th[0].shape[:2]
sheet = np.zeros((rows * H, cols * W, 3), np.uint8)
for k, s in enumerate(th):
    r, c = divmod(k, cols); sheet[r*H:(r+1)*H, c*W:(c+1)*W] = s
cv2.imwrite(out, sheet, [cv2.IMWRITE_JPEG_QUALITY, 85]); print(out, len(th), "frames @", round(fps, 2))
