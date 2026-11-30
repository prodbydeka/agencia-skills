# Animation timings

Sources are 1080×1920 at 60 fps; measured on 30 fps frame strips (1 f = 33 ms). The kit uses these values.

| Element | Timing | Notes |
|---|---|---|
| Caption word in | 0 f, on the onset | No fade, no ghost of upcoming words (R11 @ 2.4–3.4). |
| Previous word white → grey | ~3 f | The latest word is the only white Bold one, except boxed words. |
| Selection box | starts 2–3 f after the word, 3–4 f fade-in, handles grow with it | Stays until the phrase leaves (R11 "techo"). |
| Phrase out | 1–2 f | The next phrase starts empty with its first word. |
| Words on screen | 1–7, mostly 3–6 | Two lines max; breaks after punctuation. |
| Phrase rate | one every ~1.2–2.5 s | Follows the voice at ~3 words/s. |
| Elements sliding in | 4–6 f with motion blur | Crowds rising into frame (R11 @ 3.6). |
| Object pop | 6–8 f, light overshoot | Badges, nodes, plates. |
| Counter | 0.6–2 s ease-out | Stepped clocks (R17) jump between values with a camera move in between. |
| Stamp | 4–6 f fall, 3–4 f shake | Lands rotated −8° to −12°. |
| Light burst | 10–18 f up, 6–12 f hold, ~24 f fall | Reveals the next shot. |
| Camera move | 1–4 s ease-in-out | Constant: a held shot still pushes ~1.0 → 1.06. |
| End card | dim 8–10 f; logo drop ~12 f from above the frame with overshoot; name + button 5–6 f; button pressed ~10–16 f after it appears, then "Siguiendo"; hold ~2 s | R01 @ 70–73. |
| Hard cuts | 2–17 per reel (scene detection, threshold 12) | Everything else is continuous. |
| Reel length | 66–86 s | Voice ~3 words/s. |
