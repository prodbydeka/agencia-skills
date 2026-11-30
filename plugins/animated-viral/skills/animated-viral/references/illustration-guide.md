# Illustration guide

The look: soft 2.5D vector, like a premium mobile-game diorama. Smooth gradients instead of flat fills, rim light on edges, volumetric beams, warm glow on anything important, grain and vignette on top. Characters are toy-like and readable at phone size. Nothing photo-real except the rare real photo (scene type J).

## What to build in code (kit) vs what to generate
| Build in code (`av.tsx`, SVG/CSS) | Generate as an image (AI) and animate in Remotion |
|---|---|
| Characters (`Figure`) and crowds (`Crowd`) | Detailed sets: cathedral interiors, city skylines, a square with columns, landscapes |
| Objects that act: bullet, crosshair, stones, coins, candles, cage, key, hammer, shards | Complex textured props shown big (a golden reliquary, a carved tomb slab) |
| Numbers, counters, calendars, clocks, charts | Painted skies when the gradient kit isn't enough |
| Stamps, labels, documents, newspapers | |
| Maps, routes, lineage lines, rings, globes | |
| Light, washes, spotlight, particles, rain, fire glow | |
| The caption and the end card | |

Code-drawn pieces can be animated part by part on each word; images can only be moved, lit, masked and layered. So anything that has to *do* something on a word is built in code, and images are used as backdrops.

## Characters
- Round head (~1/4 of the height), two dot eyes, no mouth (a tiny one only for a shout), no nose. Skin with a soft radial gradient.
- Body is a soft trapezoid robe/coat with a vertical gradient and a lighter centre; arms are rounded capsules with a round hand. Pose with arm angles; tilt the head 5–10° for emotion.
- Identity comes from costume and props, not faces: zucchetto, mitre, crown, cardinal's hat, hood, veil, chef's hat, a halo, a beard, a colour (red cardinal, blue sash on white).
- Scale: hero 30–60 % of the frame height; crowds as silhouettes in 2–4 rows, slightly bigger toward the camera.
- Always alive: breathing (scaleY 1 ± 0.8 %), small head turns, blinking every 3–5 s.

## Sets (one world per reel)
- Pick the main setting of the story and stage it like a diorama: floor plane, back wall or horizon, one strong light source (window, candles, sun, headlights), depth with 2–3 layers for parallax.
- Light tells the mood: warm candlelight for faith and intimacy, cold blue-teal night for danger or prison, purple-orange dusk for transitions, white-gold for revelation, red for violence.
- Reuse the world: bring it back changed (lit, empty, crowded, broken, at night). That is what makes it feel like one film.

## AI background prompt template
Use one prompt per set, all with the same style line so the sets match. Generate at 1080×1920 (9:16) or larger, with no text and no people (characters are added in code on top).

```
<SET>: <what is in the place, the camera angle, the time of day, the main light source>.
Style: soft 2.5D vector illustration, smooth gradients, clean shapes, subtle grain, volumetric light beams,
warm glow, gentle vignette, cinematic depth, mobile-game diorama look, no text, no people, no characters,
vertical 9:16 composition with empty space in the top 25% for captions.
Palette: <one key from the skill: night blue-teal / gold and fire / purple-orange dusk / cardinal red and marble / brown parchment>.
```

Example: `A small medieval stone prison cell seen from the front, a barred window high on the right wall letting in a cold beam of moonlight, a wooden chair in the middle, night. Style: … Palette: night blue-teal with one warm candle.`

Put the images in `public/<slug>/bg/`, then animate them with `Camera`/`Push`, add `LightBeams`, `Particles` and `Finish` on top so they match the code-drawn pieces.

## Checklist per shot
- Does the main object or character sit between 30 % and 95 % of the height, away from the caption band?
- Is there one clear light source and a warm accent on what matters?
- Is something moving (camera, particles, breathing, light)?
- Grain + vignette on?
