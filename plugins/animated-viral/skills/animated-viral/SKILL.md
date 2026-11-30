---
name: animated-viral
description: The "Animated Viral" editing style, learned from @uncristianoinquieto. Fully illustrated story reels with no person on camera, narrated by a voice-over: one 2.5D vector world per reel that the camera moves through, toy-like characters, karaoke captions at the top with a design-app selection box on the key word, gold number badges and counters, rubber stamps, documents with highlighter, glowing map routes, light bursts and a follow-button end card. The skill goes from a topic to script options, writes the script, generates a Latin American Spanish voice and builds the reel in Remotion. Use whenever the user asks for "Animated Viral", "edición animada", "estilo animado", "estilo Cristiano Inquieto", "reel ilustrado / animado con voz en off", a story reel made of illustrations, or names this style. The user's general editing rules (≤3 words, no italics, no scale pops, square corners, cut gaps >0.1s) DO NOT apply to this style.
---

# Animated Viral

Learned from the 20 most-viewed recent reels of @uncristianoinquieto (66–86 s each, 80K to 3.3M views) and the owner's FigJam board "Animated Viral" (13 categories). Evidence (paths relative to this skill folder):
- `references/figma-board.md`: the 13 categories (what makes them up, fonts, colours, sizes and patterns). **When it conflicts with anything else here, the board wins.**
- `references/estructura.md`: how the scripts are built (beats, hook patterns, rules, Latin American Spanish). Read it before writing any script.
- `references/reel-by-reel-notes.md`: topic, world and signature devices of each reel, with seconds.
- `references/animation-timings.md`: durations and easing measured frame by frame (60 fps sources, given at 30 fps).
- `references/reference-index.md`: the best example of each device (reel @ second) and the Instagram links.
- `references/illustration-guide.md`: how to build the illustrated worlds (code vs AI-generated backgrounds) and the prompt template.
- `kit/av.tsx` + `kit/Demo.tsx`: the Remotion kit (caption, selection box, badges, counters, calendar, stamps, labels, documents, routes, light, camera, figures, crowds, particles, end card). See §0.
- `scripts/tts.mjs`: Latin American Spanish voice-over (ElevenLabs, or the macOS voices as a free draft).
- The reference videos, screenshots and full transcripts are **not** shipped (they are the creator's content). The owner's project keeps them in `Edición Animada/` (`1.mp4`–`20.mp4`, `Screenshots/<categoría>/`, `transcripts/TRANSCRIPTS.md`). If that folder exists in the current project, use it; otherwise work from the notes or watch the reels from the links in `references/reference-index.md`.
- Shared production rules (transcription, audio, export) live in the sibling plugin **minimal-viral** (`scripts/transcribe.mjs`, `references/production-lessons.md`). If it isn't installed, follow §9.

**Override:** the user's 6 general editing rules are switched OFF here. Captions of up to ~7 words, light overshoot on pops (badges, stamps, logo), rotated stamps and rounded pills are all part of the style.

**What never changes:** the reel is about the user's topic and the user's brand, never a copy of the reference creator. Do not reuse their stories, their "UCI" logo, their handle or their CTA wording. The voice is **Latin American Spanish** (neutral, man or woman), never Spain Spanish like the references.

## 0. Setup in a project (first time only)
1. Copy `kit/av.tsx` and `kit/Demo.tsx` from this skill folder into the Remotion project at `src/reels/animated-viral-kit/`.
2. Make sure `@remotion/google-fonts` is installed (`npm i @remotion/google-fonts`). The kit loads **Plus Jakarta Sans** (OFL), the free stand-in for the Gilroy-like geometric sans of the references; nothing to copy.
3. Register `AnimatedViralDemo` from `src/reels/animated-viral-kit/Demo.tsx` in `src/Root.tsx` (1080×1920, 30 fps, `DEMO_DURATION` frames) and render a few stills (`npx remotion still src/index.ts AnimatedViralDemo out.png --frame=115`) to confirm it works.
4. Voice: `scripts/tts.mjs` needs either `ELEVENLABS_API_KEY` in the environment (best quality; the user sets it in their own shell, never paste it in chat) or macOS with the es_MX voices (`say -v '?' | grep es_MX`) for drafts. Word timings come from whisper.cpp (`bin/whisper.cpp` in the project, model `large-v3-turbo`).

## 1. Core idea
**A story you can see.** Every reel is one short, true, surprising story told by a voice-over, and the screen shows exactly what the voice says at the moment it says it: if it says "bala", a bullet flies; if it says "1.006 días", the number counts up. There is no presenter. The whole reel lives in **one illustrated world** (a cell, a square, a desert, a cathedral) drawn in soft 2.5D vector with gradients, grain, glow and vignette. Instead of cutting, the camera pushes, pans and travels through objects, and the scene changes in place (the same cell comes back three times, lit differently). Something new happens every 2–4 s. Captions are calm and always in the same place (top band), so the eye can watch the illustration.

## 2. The caption system (every second of the reel)
- **Karaoke that builds up:** 1–2 centred lines at the top, max ~7 words on screen. A word appears **on its onset, never before** (no ghost words). The word being spoken is **white Bold**; earlier words of the same phrase fade to **grey #7A7D84** (Medium) in ~3 f. When the phrase ends the whole block disappears in 2 f and the next phrase starts empty.
- **The selection box** (the signature): the key word of the phrase is wrapped in a design-app text selection: 3 px border #3A74DF, translucent blue fill (≈ #272946 over the scene), two round handles #297DF9 (≈14 px) at the top-left and bottom-right corners. It appears 2 f after the word, fades in over ~4 f, stays white even when it is no longer the current word, and leaves with the phrase. About one every 2–4 s: the noun, number, name or "polémica" word (tatuajes?, dinosaurios?, muerto?, 900, techo).
- **Font:** geometric sans (Gilroy-like) → **Plus Jakarta Sans** 600/700 in the kit. 58–64 px. Sentence case, all Spanish punctuation (¿ ? ¡ ! « » : , .).
- **Placement:** line 1 at y ≈ 290, line 2 ≈ 345 (the 14–24 % band). It never moves, never covers the main illustration, never goes in the bottom 20 %. Text gets a soft dark shadow so it reads on bright skies.
- Phrases follow the speech: break after punctuation or every ~6 words (`toPhrases()` in the kit does it from word timings).

## 3. Hook (0–3 s)
No title card, no logo, no intro. Frame 1 is **the strongest image of the story already moving** (the Pope in the popemobile with the bullet coming, a saint on a burning gridiron, a T-rex reading the Bible, deformed feet in sandals) and the caption starts on the first word with a question or an impossible-sounding claim. The polémica word of the hook gets the selection box. Patterns (details in `references/estructura.md`):
- **"¿Sabías que ___?"** + a fact that sounds impossible ("¿Sabías que la Biblia prohíbe hacerse tatuajes?").
- **"¿Por qué ___?"** about a strange detail ("¿Por qué la Madre Teresa tenía los pies deformados?").
- **"Si ___, ¿por qué ___?"** (a contradiction the viewer has wondered about).
- **Cold-open claim**: a declarative sentence that already contains the twist ("El hombre que disparó a Juan Pablo II solo le hizo una pregunta.").
Sentence 2 opens a loop ("Y lo que puso hizo que todos soltaran sus piedras.", "Y todavía hoy nadie sabe quién era.").

## 4. Scene types (the reel moves between them inside the same world)
| Type | When the script… | Recipe |
|---|---|---|
| **A. Illustration + text** (default, ~45 % of runtime) | tells the story: who, where, what happens | Toy-like characters (`Figure`: round head, dot eyes, no mouth, soft robe with rim light) in a set with depth (cell, square, hall, field). Characters 30–60 % of the height, lower-middle third. Crowds as repeated silhouettes (`Crowd`). Window light and volumetric beams (`LightBeams`). Slow push (`Push`, 1.0→1.06) on every held beat. |
| **B. Illustration animation** | names an action or an object | The object acts the verb on its onset: a bullet flies with a trail (`Projectile`), a crosshair locks (`Crosshair`), a hammer hits, marble shatters, stones fall, a box opens, a cage drops, rain, fire, an explosion. Camera zooms through objects or slides a split screen (kangaroo │ penguin). |
| **C. Numbers + counters** | says a number, a date, a duration, a quantity | Dark pill with a gold number + small unit (`NumberBadge`: "1.006 días", "907 hombres", "+100 trozos"), counting up or down (`count`). Clocks that run (`Countdown`: 59:58 h → 01:30 h, red near the end). Tear-off calendars (`CalendarCard`: MAYO 13). Objects as bar charts (`ObjectBars` with `Candle`: ages as candles + a dashed reference line). Placed near the object (y 55–75 %), never in the caption band. |
| **D. Documents + proof** | quotes a source: Bible, law, newspaper, letter | Paper with book serif (`DocumentPage`): the quoted line gets a yellow marker sweep (#F5D547) and the rest dims; a citation pill under it (Isaías 1,3 · Salmo 22). Newspapers with a gothic masthead, edicts with a wax seal, ID cards, a polaroid + letter. The camera tilts toward the quoted line. |
| **E. Maps + lines + diagrams** | a journey, a lineage, a comparison, a structure | Navy map silhouette (#1A2A5A) with a gold route that draws node by node (`RouteLine`, labels in sans Bold). Constellation-style lineage lines that branch (Abraham → Ismael / Isaac). Icon rings, a globe with a measurement, a 24-hour clock of history, a phone mockup with labels. The line draws in sync with each place named; the full diagram returns at the end. |
| **F. Stamps + labels** | a verdict, a myth, a correction, context | Rubber stamp that slams in rotated −8° to −12° with a small shake (`Stamp`: ¿LEPRA?, FALSO, DE VERDAD, PROHIBIDO, COMPLETO). Context labels next to the object (`Label`: "Hamburgo, 1839", "Roma, 2018", "tapada desde 1555", name plates on cream with "?" before the reveal). |
| **G. Background + text (breath)** | a transition, a time jump, a pause | 1–3 s with no protagonist: night sky with stars (`NightSky`), sunset over hills (`GradientBg` + `Hills`), empty parchment, red velvet, ruins, a table with candles. Only the caption. The next element enters on this same background. |
| **H. Text animations (in-world text)** | a written word matters in the story | Text that belongs to the world, not the caption: letters written by a finger in the sand that then glow gold, a word written by a quill, 3D gold letters ("CUM CLAVE", "777"), text dissolving into dust, question marks drawn on a misted window. One or two per reel, at the key moment. |
| **I. Light + color transitions** | a revelation, a climax, danger | God rays + bloom from a point (`LightBurst`) on Dios / resucitó / vida / victoria; white flash for explosions; red wash for danger (`ColorWash`); a spotlight that darkens everything but the protagonist (`Spotlight`). The light fills the screen and reveals the next shot: this replaces most cuts. |
| **J. Real photo (rare)** | the person or the object is famous and real | A real photo only when the real thing matters (a famous sculpture, a real person), graded warm and vignetted, with illustrated props on top (hammer, shadow, counter) and a place-and-year label. 2–6 s, then back to illustration. |
| **K. CTA end card** | last ~4 s | The final scene darkens and blurs, the brand logo drops from the top with a light bounce, the account name appears and a "Seguir" button gets tapped and turns "Siguiendo" (`EndCard`). Caption: "Sigue a <cuenta> para más historias así." Variants: "Comenta <PALABRA> y te lo envío" with a comment bubble, or a lead magnet card ("Guía … GRATIS · link en la bio"). Always the user's brand. |

## 5. Placement against the script
- **The noun rule:** every concrete thing the voice names (object, person, place, number, date, document) appears **on the onset of its word** and stays until the clause ends or the next object replaces it. One main object at a time.
- **One world per reel**, chosen from the story's main setting. It comes back and evolves (day → night, empty → full, intact → broken) instead of cutting to unrelated places. A second or third set is fine for a time or place jump, entered through light, a camera move or a breath shot.
- **Rhythm:** a new visual event every 2–4 s; a selection box every 2–4 s; one number badge every ~8–15 s when the story has numbers (most do: aim for 3–6 per reel); one stamp or document per reel at the proof beat; one light burst at the climax; one breath shot between chapters.
- **Palette key per reel** (pick one and keep it): night blue-teal, gold/fire, purple-orange sunset, cardinal red with marble, brown parchment. Accents are always warm gold; red only for danger.
- **The midpoint question** of the script ("¿Cómo pudo fallar?", "¿De verdad hay alguien dentro?") gets a pause: a breath shot or a camera stop with the question boxed.
- **The ending** returns to the hook image, now changed (the bullet inside the crown, the tomb with flowers), under the antithesis line, then the end card.
- Durations: 65–85 s, ~3 words/s, 190–240 words. Hard cuts only 3–17 per reel; everything else is camera moves and in-place changes.

## 6. Animation logic (feel: storybook, soft, warm; small overshoot allowed)
At 30 fps (measured details in `references/animation-timings.md`):
- Caption: word appears on its onset (0 f fade); previous word white → grey over 3 f; selection box 2 f after the onset, opacity and handle scale 0→1 over 4 f; phrase out in 2 f.
- Camera: continuous eased moves (`Camera` keyframes, ease-in-out cubic), 1–4 s each: push-ins of 5–25 %, pans along the set, travel through a window or an object into the next scene. Never static for more than ~1.5 s (at least a 1.0→1.06 push).
- Objects and characters enter with a short slide (40–80 px) plus motion blur over 4–6 f, or grow from a point with a light overshoot (`outBack`) over 6–8 f.
- Number badges: pop 0.85→1 with light overshoot over 7 f; counters run 0.6–2 s with ease-out, the last digits slowing down.
- Stamps: fall from 2.2× to 1× in 5 f (ease-in, like a slam), 4 f of decaying shake.
- Routes and lines: draw 4–8 px with glow, node pops (8 f, overshoot) when the line arrives, labels with the node.
- Light bursts: grow from a point over 10–18 f, hold 6–12 f, fall back over ~24 f into the next shot.
- End card: dim + blur 10 f; logo drops in 12 f with overshoot; name and button fade in over 6 f; the button is "pressed" ~16 f later (scale 0.94 for 4 f) and turns "Siguiendo".
- Ambient life on every shot: breathing characters, flickering candles, drifting dust/embers (`Particles`), twinkling stars, beams that breathe.
- Never: emoji, stickers, template wipes, hard jump cuts on a held scene, flat colour without texture, captions in the middle of the image.

## 7. Tokens
```
font     Plus Jakarta Sans 600 (grey caption words) / 700 (current + boxed word) / 800 (numbers, stamps, names)
         book serif (Times-like) only inside documents
caption  58–64 px · y 290 / 345 · white #FFFFFF · past words #7A7D84 · soft shadow
box      stroke #3A74DF 3 px · fill rgba(42,92,210,.28) · handles #297DF9 Ø14 + 2 px white ring
numbers  gold #FFD27A + glow · pill rgba(28,26,30,.82) radius 14 · danger #E84A3C · cold #BFE3FF · 90–150 px, unit 40 %
stamps   red #D62B2B · green #2E9B4F · white text 800 caps · rot −8°…−12°
labels   pill dark or cream #F1E6CC · 20–28 px 700
paper    #E8DCC0 · marker #F5D547 · quote red #E0573A
maps     navy #1A2A5A on black · route/nodes gold #F2C26B · lineage green #6EE7A8
worlds   night #0B1026→#2A2F5A · sunset #2A1E4A→#F6B26B · parchment #1E130B→#6B4A2E · velvet #3A060B→#7A0F14 · teal #0E1A22→#35596A
light    core #FFF4D6 · gold #F7C86A · danger wash #8E1020→#E0393E
cta      logo Ø150 at y≈1210 · name 34 px 800 · button #2D7CF6 → "Siguiendo" #3A3A3C
texture  grain 8–10 % overlay + vignette 0.6 on every shot
```

## 8. Workflow when the user asks for this style
The user normally gives **only a topic** ("un video sobre por qué los católicos se persignan"). Go step by step and stop for the user where marked.

1. **Research.** Look up the facts with web search before proposing anything: dates, numbers, names, places, the source (Bible verse, document, historian). Keep a source list. A story in this style lives on 3–6 concrete numbers and one surprising detail; find them. If the facts are disputed, say so and pick the most solid version ("según la tradición…").
2. **Script options (stop).** Propose **3 angles**, not full scripts. For each: the hook line (two hook types from `references/estructura.md`), the twist it builds to, the 4–6 beats in one line each, the closing antithesis, the world it would be drawn in, and which devices it uses (numbers, document, map, stamp). Ask the user to pick one or mix them.
3. **Script (stop).** Write the chosen script following `references/estructura.md`: 190–240 words (~70 s at 3 words/s), short sentences, Latin American neutral Spanish, one midpoint question, the antithesis close and the user's CTA. Under each sentence mark the key word for the selection box and the visual it gets (scene type from §4). Ask for the account name, logo file and CTA type if they are not known yet (save them in `out/<slug>/brand.md` for next time). Get a yes or edits before generating the voice.
4. **Voice.** Ask once: man or woman voice (and keep the answer in `out/<slug>/brand.md`). Generate it with `scripts/tts.mjs` (§0): ElevenLabs with a Latin American voice if the key exists, otherwise the macOS es_MX voice as a draft, and say it is a draft. Then get word timings with whisper (`--model large-v3-turbo --language es`) into `out/<slug>/words.json` and a readable `transcript.md`. Check the transcript against the script and fix misheard words in `words.json` (the script is the truth for spelling).
5. **Scene plan + planning page (stop, unless the user says to go straight to the build).** Pick the world and the palette key (§5). Assign each phrase a scene type and its objects using the noun rule. Publish an HTML page: the script with timestamps on the right, the planned scene on the left (world, objects, numbers, camera move) citing a reference reel and second from `references/reference-index.md`, shown as a short looping video excerpt cut from `Edición Animada/N.mp4` when the project has it (2–4 s, 360 px h264, muted, autoplay loop), otherwise as a still or a description with the IG link. Each scene gets Construir / Simplificar / Saltar plus a notes box and a "Copiar mis decisiones" button. List open questions at the top (logo, music, any real photo, AI backgrounds).
6. **Assets.** Build characters, objects, badges, maps, stamps and light in code with the kit (`references/illustration-guide.md`). For detailed backgrounds (a cathedral interior, a city skyline, a landscape) write the AI image prompts from the guide's template, one per set, and ask the user to generate them (or use any image tool this session has). Put images in `public/<slug>/`. Never use the reference creator's frames as assets.
7. **Build** in Remotion (`src/reels/<slug>/Reel.tsx`), 1080×1920 @ 30 fps, with `src/reels/animated-viral-kit/av.tsx`. One `<Camera>` per world with keyframes on the script's onsets; captions from `toPhrases(words, boxes)`; every object timed to its word. `<Finish />` (grain + vignette) on top of everything. Voice track + soft music bed (−20 to −24 LUFS under the voice) + small SFX on events (whoosh on camera travel, pop on badges, thud on stamps, chime on light bursts).
8. **Verify** by rendering stills at each scene boundary, at every badge/stamp/document, and at 3 random frames per 10 s. Check that the caption never collides with an object, that each object lands on its word, that numbers use Spanish format (1.006, 1,5; years without a dot), and that nothing sits in the bottom 20 % except the end card.
9. **Render and export.** Normalize to −14 LUFS / −1.5 dBTP at 48 kHz, export into the project's exports folder with a descriptive title, keep earlier versions as `… v2`, and list what changed in each revision.

## 9. Production rules if minimal-viral isn't installed
- Transcribe with whisper.cpp `large-v3-turbo`, `--language es`, word-level JSON `[{text,startMs,endMs}]`.
- Captions and objects land on word onsets (aim 1 f before). Keep ~200 ms of tail after sentence-final words when trimming the voice.
- Render with `--scale=2 --codec=h264 --crf=16` for a 2160×3840 master; deliver an H.264 MP4 that plays on Mac/iPhone.

## 10. Improving this skill (shared with the whole agency)
This skill is shared through the private GitHub repo `prodbydeka/agencia-skills` (plugin `animated-viral`). Every user gets updates from there, so lessons that stay in one person's memory never reach the team.

**When to offer it:** at the end of a reel, or when the user explicitly asks, if during the session the user corrected or added something about *the style itself* that should apply to every future reel (a timing, a size, a colour, a placement rule, a script rule, a new scene type, a mistake to avoid). Do not offer it for brand-specific choices, one-off client requests or personal taste that contradicts `references/figma-board.md`. Ask once, briefly: "¿Quieres que lo proponga como mejora de la skill para toda la agencia?" Only continue on a clear yes.

**How to propose (never edit `main` directly):**
1. Check `gh auth status` (the user must be logged in and have access to the repo; if `gh` is missing, tell the user to run `brew install gh` and `gh auth login --web`).
2. Clone into a temporary folder: `gh repo clone prodbydeka/agencia-skills <tmp>/agencia-skills`. Never edit the installed plugin copy under `~/.claude/plugins/`, it gets overwritten on update.
3. Create a branch `propuesta/<short-kebab-topic>`.
4. Edit only files under `plugins/animated-viral/skills/animated-viral/`. Make the smallest change that captures the lesson, in the same tone and format as the surrounding text, in the right section. Do not bump the version in `plugin.json` (the owner does that when merging).
5. Commit with a short message, push the branch, and open a pull request with `gh pr create --base main`. The PR description, in Spanish, says: what changed, why (what went wrong or better in which reel, with timestamps if possible), and who proposed it.
6. Give the user the PR link and tell them the owner (prodbydeka) reviews and approves it; the change reaches everyone after it is merged.

**If the user is the owner (`gh api user --jq .login` is `prodbydeka`):** still use a pull request unless they say to push straight to `main`; when merging, bump `version` in `plugins/animated-viral/.claude-plugin/plugin.json`.
