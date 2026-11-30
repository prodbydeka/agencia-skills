---
name: animated-viral
description: The "Animated Viral" editing style, learned from @uncristianoinquieto. Fully illustrated story reels with no person on camera, narrated by a Latin American Spanish voice-over (ElevenLabs). Every scene is drawn frame by frame in code with light, fire, smoke, fur, glass and metal, and the camera travels through one place per idea (continuous planes, cuts only on the word that brings a new place). Karaoke captions at the top with a design-app selection box on the key word, gold number badges and counters, stamps, documents with highlighter, map routes, light bursts and a follow-button end card. Goes from a topic to script options, the script, the voice and the finished reel in Remotion. Use whenever the user asks for "Animated Viral", "edición animada", "video animado", "reel ilustrado / animado con voz en off", "estilo Cristiano Inquieto", or a story explained with drawings. The user's general editing rules (≤3 words, no italics, no scale pops, square corners, cut gaps >0.1s) DO NOT apply to this style.
---

# Animated Viral

Learned from the 20 most-viewed reels of @uncristianoinquieto (66–86 s, 80K–3.3M views), the owner's FigJam board "Animated Viral" and the first client reel built with it. Paths are relative to this skill folder.

- `references/figma-board.md`: the 13 categories (what makes them up, fonts, colours, sizes). **The board wins on looks.**
- `references/metodo-planos.md`: **how a reel is built** (places, planes, cuts, the hook, the review loop). Read it entirely before the first reel of a conversation.
- `references/estructura.md`: how the scripts are written (beats, hooks, Latin American Spanish).
- `references/elevenlabs.md`: the voice: account, API key, choosing a voice, credits. Send this to anyone setting up the skill.
- `references/reel-by-reel-notes.md`, `references/reference-index.md` (devices + IG links), `references/animation-timings.md`, `references/illustration-guide.md`.
- `kit/engine/engine.tsx`: **the drawing engine** (canvas per frame: camera, light, flames, embers, smoke, stars, pines, fur, glass, metal, textures, word timings). `kit/engine/characters.tsx`: bear, cub, dog, person, fish, dressing sheet, paw: use them as models to draw new characters the same way.
- `kit/av.tsx`: the overlay kit on top of the canvas (caption with selection box, number badges, counters, calendar, stamps, labels, documents, end card, grain/vignette). `kit/Demo.tsx`: small demo of the overlay kit.
- `kit/ejemplo/plano-bosque.ts` + `voice.ts`: a finished 18-second plane (burning forest → fish of light → aerial map → ashes) to see the level and how a plane is written.
- `scripts/tts.mjs`: ElevenLabs voice (reads the key from `.env.local`), or macOS es_MX voices as a draft.
- The reference videos are not shipped (creator's content). The owner's project has them in `Edición Animada/` (`1.mp4`–`20.mp4`, `Screenshots/`, `transcripts/`).

**Override:** the user's 6 general editing rules are OFF here. **Never** copy the reference creator's stories, logo, handle or CTA; the reel is about the user's topic and brand. The voice is **Latin American Spanish** (or the brand's own variant, e.g. Costa Rican voseo).

## 0. Setup in a project (first time only)
1. Copy `kit/engine/` to `src/reels/av-engine/` and `kit/av.tsx` + `kit/Demo.tsx` to `src/reels/animated-viral-kit/` in the Remotion project. `npm i @remotion/google-fonts` if missing (the kit loads **Figtree**, the font of the references).
2. Voice: follow `references/elevenlabs.md` with the user (their own account, a key with Text to Speech + Voices: Read, saved by them in `.env.local`, which must be in `.gitignore`). Never ask for the key in chat. Ask for the voice ID of the voice they choose and save it in `out/<brand>/brand.md`.
3. Word timings: whisper.cpp (`bin/whisper.cpp`, model `large-v3-turbo`) is only needed for the macOS draft voice; ElevenLabs returns the timings itself (`<out>.words.json`).
4. Render one still of `AnimatedViralDemo` to check fonts load.

## 1. Core idea
**A story you can see.** One short, true, surprising story told by a voice, and on screen, drawn and moving with every word, exactly what the voice says: the real thing, big, with light and volume, doing what the voice says. Not diagrams with labels, not flat icons, not still images.
- **Drawn in code, frame by frame** (`<Canvas draw={(g, t) => …} />` from the engine): gradients, additive light, flames, smoke, embers, fur textures, glass, metal, rim light, shadows. Big things: the main thing fills half the screen or more.
- **Places and planes:** each thing the voice talks about has its place (a burning forest, an operating room, a market stall). A plane is one place with one camera; inside it there are **no cuts**: the camera travels from one thing to the next with the voice (pushes, pans, climbs to an aerial view and comes back down, dives into a microscope view of the same thing). Cuts only to change place, on the word that brings it, after the action has finished. Full rules in `references/metodo-planos.md`.
- **Everything moves all the time**, and always because of what the voice says. No second without change.
- Captions are calm and always in the same place (top band) so the eye watches the drawing.

## 2. Captions (overlay kit)
- Karaoke that builds up: 1–2 centred lines at the top (y ≈ 290/345), max ~7 words, a word appears on its onset (never before), the current word white Bold, earlier words grey #7A7D84. The phrase leaves in 2 f.
- **Selection box** on the key word of each phrase: 3 px #3A74DF border, translucent blue fill, round handles top-left and bottom-right. One every 2–4 s.
- Figtree 600/700, 58–64 px, sentence case, all Spanish punctuation. Numbers in digits on screen even if the voice says them in words (merge the tokens: «dos mil diecisiete» → «2017»).
- Brand logo: if the brand wants it visible, a small white tile bottom-left (~112 px) on every shot, original PNG, never altered.

## 3. Hook (0–3 s)
No title, no logo, no intro. Frame 0 is the most spectacular moment of the story already moving (the camera flies in through the flames to the burned bear; the bullet is already flying). The caption starts with the question or the impossible claim, polémica word boxed. Patterns in `references/estructura.md`; make two first-second ideas and keep the stronger (`references/metodo-planos.md` §5).

## 4. What a plane can contain (scene vocabulary)
| Need | How |
|---|---|
| A place | Layered background (sky, far ridge, back trees, ground, mid trees, foreground) with parallax under the camera, one strong light source, texture. |
| Characters | Toy-like: round heads, dot eyes, fur/cloth textures, volume shading, breathing. Build them like `characters.tsx`. |
| An action | The object does the verb on its word: flies, burns, wraps, tears, peels, drops, stitches, opens, grows, heals. |
| A number | `NumberBadge` (gold pill, counts up/down), `Countdown`, `CalendarCard`, a calendar or clock drawn in the scene. Spanish format (1.006 · 1,5 · years without a dot). |
| A source | `DocumentPage` with marker sweep, a monitor or newspaper drawn in the scene, a citation `Label`. |
| A journey | A route that draws node by node on a map or a globe; the camera falls into the destination. |
| A verdict | `Stamp` (NO SIRVE, FALSO, DE VERDAD, LIBERADAS…) slamming in rotated. |
| Something inside | Dive the camera into the same thing (skin → collagen fibres with cells): no cut, it is the same thing closer. |
| Climax | Light: `flash`, `rays`, `glow`, a wash of colour. |
| CTA | `EndCard` (logo drops, Seguir → Siguiendo) over the last scene, blurred with `endCardBlur`. |

## 5. Rhythm
- 65–85 s, 190–230 words at ~3 words/s. A new visual event every 2–4 s; a selection box every 2–4 s; 3–6 number badges; one stamp or document at the proof beat; one light burst at the climax.
- 6–10 planes per reel; a plane lasts at least 1.5 s; a hard cut only between places.
- Colour and light everywhere: nothing grey or flat. One palette key per place, warm gold accents, red only for danger.

## 6. Workflow
The user normally gives **only a topic**. Stop for the user where marked.
1. **Research** with web search: dates, numbers, names, places, the real source. Keep a source list; mark what is tradition or disputed. Find the surprise, the rule it breaks, the mechanism step by step, 3–6 numbers and 2–3 everyday comparisons.
2. **Script options (stop).** 3 angles, not full scripts: two hooks each, the twist, 4–6 beats, the closing antithesis, the places it would be drawn in, the devices. The user picks or mixes.
3. **Script (stop).** Follow `references/estructura.md` (and the brand's own script format if it has one). 190–230 words, short sentences, Latin American Spanish (or the brand's variant), the key word of each sentence marked. Check every claim against the sources; never invent data. Count words and estimate seconds. Get a yes before the voice.
4. **Voice.** `node <skill>/scripts/tts.mjs script.txt public/<slug>/voz.wav --voice <ID> [--speed 1.05]` from the project folder (it reads `.env.local`). It prints the credits used. One take; if a sentence sounds wrong, change the sentence and redo once. Merge spelled numbers into digits in the words file for the captions.
5. **Plan (`out/<slug>/plan.md`).** The places, the planes, and per sentence: what is seen from its first word to its last, the strongest word, where the camera goes, and whether it continues or cuts (and on which word). Someone reading only "what is seen" should be able to tell the story.
6. **Build plane by plane** in `src/reels/<slug>/`: `voice.ts` (word times via `voice(words)`), one file per plane (`drawX(g, t)` with `camKeys`/`keys` on word times), and `Reel.tsx` (the `Canvas` switching planes 1 frame before the word that brings each place + overlays from `av.tsx` + voice + soft music bed + SFX on events). Every time is a word time (`V.at("palabra")`), so a new voice re-times everything.
7. **Review in motion (the part that matters most).** After each plane: render it low-res (`npx remotion render … --frames=a-b --scale=0.4`) and look at a contact sheet (`ffmpeg … -vf "fps=1.5,tile=7x4"`). Fix what looks wrong before the next plane. Then the whole reel the same way. What to look for is listed in `references/metodo-planos.md` §7.
8. **Render and export.** `--scale=1 --crf=17`, then loudness −14 LUFS / −1.5 dBTP, AAC 48 kHz, faststart, into the exports folder with a descriptive name; keep earlier versions as `v2`, `v3`. Check the export with a final contact sheet before sending it.

Performance: blurs and shadows per object per frame are slow. Pre-render repeated soft things as cached sprites (the engine does it for flames and glows); a 90 s reel should render in a few minutes.

## 7. Improving this skill (shared with the whole agency)
Shared through the private repo `prodbydeka/agencia-skills` (plugin `animated-viral`).

**When to offer it:** at the end of a reel, if the user corrected something about the style or the method that should apply to every future reel. Not for brand-specific choices. Ask once: "¿Quieres que lo proponga como mejora de la skill para toda la agencia?"

**How:** `gh auth status` → `gh repo clone prodbydeka/agencia-skills <tmp>` → branch `propuesta/<tema>` → edit only `plugins/animated-viral/skills/animated-viral/` (never the installed copy under `~/.claude/plugins/`) → commit, push, `gh pr create --base main` with a Spanish description (what, why, who) → give the user the link. Don't bump the version; the owner (prodbydeka) does it when merging.
