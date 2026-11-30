# Measured animation timings (30 fps frame strips)

Measured by stepping through the references at 30 fps (strips made with `ffmpeg -vf fps=30,…,tile=12x2`). f = frames at 30 fps. Reel numbers refer to `IG REFERENCES/N.mp4`.

| Move | Reference | Measured | Feel | Recreate |
|---|---|---|---|---|
| Karaoke light-up | R1 6.6–7.4 "Want to know what it *Is*" | the whole line is laid out; the next word sits at ~30% white, then reaches 100% in 3 f on its onset. Line 2 is laid out while line 1 is still lit | spoken, steady | colour interpolate rgba(255,255,255,.32)→1 over 3 f, linear, at onset −2 f |
| Phrase exit | R1 4.0–4.3 | the lit phrase blurs (0→8 px) and fades over 3–4 f; the next phrase starts on its first onset | soft swap | opacity 1→0 + blur 0→8 px, 4 f |
| Italic word in a caption | R4 1.0 "*Five*", R2 1.0 "*Style*" | same light-up as the other words; no extra animation. It reads as special through font and size only | — | — |
| Card / icon pop-in | R4 2.6–3.4 Claude tile, R4 6.0 icons | appears with blur and slight scale over ~5–6 f; icons in a row stagger ~4–6 f each (one per spoken noun) | crisp product UI | opacity 0→1, blur 10→0, scale 0.92→1, 6 f, ease-out (0.16,1,0.3,1) |
| Money count-up | R1 0.1–2.0 ($88,011 → $282,000), R7 0.0–1.8 | the number fades in from heavy blur over ~6 f while it already counts; ~$100k per 0.13 s at first, slowing toward the end (ease-out); total ~1.8 s; on arrival it turns mint green with a glow, and green particles burst up for ~10 f | slot-machine then settle | value = interpolate(t, ease-out cubic); textShadow 0 0 24px #22C55E on arrival; 12–20 particle divs flying up/out over 10 f |
| Price strikethrough | R9 3.9–4.7 "$1,200 ↷ $299" | the red strike line draws L→R across the old price in ~5 f; the curved arrow draws in the next ~5 f; the new price appears grey and then pops green with particles ~3 f later | quick sequence | three stages staggered 5 f, each 5 f long |
| Hand-drawn red circle | R3 49.5–51, R9 8.3–9.0 "November 15th" | the word appears first; ~6–8 f later an imperfect ellipse (#E5484D, ~3 px) draws around it over ~10–12 f | marker | SVG path, strokeDashoffset, ease-in-out |
| Split panel slide-down | R1 3.8–4.6 | caption blurs out (4 f) → footage blurs ~15–20 px and is pushed down while the blue panel slides in from above over ~12 f, ease-out; the card inside arrives blurred and sharpens with the panel | push | panel translateY −100%→0, footage translateY 0→+42% plus blur, 12 f, ease-out (0.16,1,0.3,1) |
| Card → footage blur cut | R2 12.6–13.4 | hard cut from a crisp UI scene to heavily blurred footage (~25 px), which sharpens over ~8–9 f | soft landing | blur 25→0 px, 9 f, ease-out |
| Footage → card | R1 9.5, R2 7.5 | footage blurs 0→20 px over 3–4 f, then a cut (or the card slides over it) | soft cut | blur 0→20, 4 f, then cut |
| Full-screen word-by-word | R4 7.4–10.4 "So does / that / editing / is / officially / *dead?*" | a hard cut to blue; each word replaces the previous one on its onset, no fade, centred, same size; the last word is the italic | punchy | conditional render per onset |
| Chapter diamond in | R6 10.5–11.5 "1 Being amazing" | the diamond fades and blurs in over ~4 f; the title lights grey→white with the karaoke; the subtitle line appears ~6 f later; the diamond holds while the step lasts (even across cuts) | calm UI | diamond opacity/blur 4 f; title karaoke; subtitle fade 5 f |
| Jump-cut reframe | R6 11.1 | a hard cut between a tight and a medium framing on an onset; overlays stay put | invisible cut | two framings: scale 1.0 and ~1.25 with a slight x/y offset |
| Zoom-out into phone | R6 13.0–14.5 | the footage shrinks from 100% to ~88% with growing corner radius in ~10 f, then keeps shrinking to ~45% inside a phone frame while a wall of reels fades in around it (~0.7 s total), ease-in-out | reveal | scale + borderRadius interpolate, ease-in-out cubic |
| Comment typing | R2 55.5–57.4 "Premium", R3 54–56 | the caption lights up first; the comment bar is already there; the word types in at ~10–12 chars/s with a caret, then the send button is pressed and the comment appears above | real UI | slice(text, n) per frame; caret blink 15 f |
| Prompt typing (Claude UI) | R2 8.0–12.5, R5 21.5–23.5 | the cream Claude screen; the prompt types at ~12–15 chars/s while the camera slowly zooms toward the text; attachments sit as chips under the prompt | live demo | typing + scale 1→1.15 over the typing span |
| Diagram build | R10 9.0–17.5 swatches, R12 49–51.5 curve, R6 36.5–38.5 nodes | each element enters in 8–15 f (scale 0.9→1 + fade, or a line drawing on), one per keyword; the label fades in with its element; the camera pushes in slowly across the build | assembling | stagger by word onsets; camera scale 1→1.08 over the scene |
| Progress ring | R12 9.0–10.5 "12% → 92% → 95%" | the ring arc grows while the % counts; ~0.5 s per step; ease-out | gauge | strokeDasharray + count-up |
| Countdown circle | R6 whole reel (60 → 0) | a small circle bottom-left, the number ticks every real second, and a thin ring depletes; it hits 0 at the CTA | urgency | Math.ceil(remaining) |

## Cut statistics (approx., from the 2 fps sheets)
- Something visually changes every ~1–2 s. Talking-head-only stretches rarely exceed ~3 s.
- Talking head ~40–50% of the runtime; the rest is split panels, full cards, UI b-roll and diagrams.
- Reel length 48–69 s; speech ~3.2–3.5 words/s; no long pauses (tight cuts between sentences).
