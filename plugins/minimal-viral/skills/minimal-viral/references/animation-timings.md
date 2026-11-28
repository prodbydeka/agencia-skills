# Measured animation timings (every-frame strips)

Measured by stepping frame by frame through the references (`references/data/strips/*.jpg`, made with this skill's `scripts/frame_strip.py`). f = frames at 30 fps.

| Move | Reference | Measured | Feel | Recreate |
|---|---|---|---|---|
| Caption lockup change | R9 0.40–1.60, R2 0.0–1.2 | 0 f: the old lockup disappears and the new word shows on the word's onset frame | hard swap, editorial | `opacity` step on `startMs`. No easing |
| Setup word appear | R2 "is a", R14 "good side of" | 0–2 f, each word placed at its **final** position with gaps left for words still to come | typewriter in place | word-level step, or 2 f fade |
| Karaoke fill (single-line mode) | R16 7.30–7.47 "don't", R10 pills | word arrives at ~35–45% white (grey), reaches 100% in 4–5 f (~0.15 s) | soft, spoken | color interpolate grey→white over 5 f, linear |
| Hero word in | R9 6.47–6.57 "positive" | 3–4 f from ~40% opacity + ~6 px blur to sharp white | quick, lit | opacity 0.4→1 and blur 6→0 over 4 f, ease-out |
| Highlight box wipe | R16 7.57–7.73 "passionate", R11 20.63–21.0 "macronutrients" | the box grows L→R from a thin bar; the text is clipped by the **same** mask. 5–6 f for a short word, ~11 f for a long one (≈ 0.03 s per letter) | marker stroke | `clipPath inset(0 X% 0 0)` from 100%→0, ease-out cubic, 0.18–0.37 s |
| Quote box (blue) | R3 56.97–57.35 | box opacity 0→1 over ~7 f (0.3 s); text starts 4 f later as a blur-in (~3 f) | calm | box fade 0.3 s; text blur-in 0.1 s at +0.13 s |
| Blue line draw-on | R9 5.94–6.24 | the stroke reveals from off-frame over 9 f (0.3 s), then holds still | swoosh then rest | SVG `strokeDashoffset`, ease-out (0.16,1,0.3,1) |
| Blue line exit / scene wipe | R9 7.74–7.94, R13 57–59 | the arc swings across the frame (rotates around an off-screen pivot) in 6 f (0.2 s) with heavy directional motion blur; the old text smears sideways and goes over the same 4–5 f | fast whip | rotate 0→~120° around an off-frame pivot, ease-in-out, plus a horizontal blur smear on the text |
| Next text after the wipe | R9 7.94–8.04 | blur-in of 3–4 f | — | as for hero word in |
| Orb / sphere birth | R11 19.07–19.60 | appears as a point, then scales to 100% over 15–16 f (0.5 s), ease-out, no overshoot. Next orb starts ~0.45 s later and they overlap | organic grow | scale 0→1, ease-out quint, 0.5 s, stagger 0.45 s. (The one scale-in the style allows: objects born from a dot) |
| Footage → card | R1 3.55–3.75 | footage gaussian-blurs out over 4–5 f (0.15 s), then a hard cut to the card | soft cut | blur 0→30 px, 0.15 s, then cut |
| Card elements in | R1 3.75–3.92 | the dot and label slide ~60 px with motion blur and settle in 4 f; the arc draws in 8 f (0.33 s) | precise | translate plus blur 8→0, 4 f |
| Card → footage | R1 5.25–5.50 | the card blurs out over 3–4 f; the footage starts blurred and sharpens over 2–3 f | soft cut | mirror of the move above |
| Neon pill list item | R10 52.8–56.4 | the empty dark pill with a glowing outline slides/expands from the left in ~6 f; caps text types in grey→white over ~12 f; the previous pill's glow dims when the next one arrives | UI build | width 0→100% 0.2 s; per-character karaoke |
| Painting / still hold | R16 14.5–15.7 | a continuous slow push-in plus a strong radial zoom blur during the whole hold, then a hard cut to the next still | speed-ramp dream | scale 1.0→1.06 across the hold; radial blur that drops off toward the centre |
| Hook title | R2, R9, R12, R13 | static from frame 0, no entrance, held 2.5–5 s, gone at a hard cut | poster | none |
| Paper tear reveal | R18 2.3–3.5 | the next painting shows through a torn-edged hole that grows over ~10 f | analog | animated torn-edge alpha mask |
| Colour wash flash | R20 6 s, 28 s, 32 s | 2–4 f orange/red monochrome tint over the footage on a cut | light leak | overlay a tinted solid, `mix-blend: color`, 3 f |

## Cut statistics (all 21 reels, frame-difference detector)
- Median shot 1.33 s, mean 1.82 s. Talking-head-led reels (R9–R13): ~18–24 cuts/min, median shot 2.0–2.4 s. Essay/voice-over reels (R4, R5): ~46 cuts/min, median shot ~0.95 s. Promo (R20): 87 cuts/min.
- 83% of cuts land within 150 ms of a word onset; median offset −20 ms (the cut lands a hair before the word).
- 29% of cuts land on the first word after punctuation, against a 13% base rate. Cuts favour clause starts.
- Words per second: 2.6–4.3 (median ~3.5). No silence trimming beyond natural speech: gaps ≥ 0.3 s exist between sentences.
