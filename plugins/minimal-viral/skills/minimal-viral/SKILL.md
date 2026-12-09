---
name: minimal-viral
description: The "Minimal viral" editing style (clean premium minimal, Arthur-Brooks-style psychology reels). Hero-word caption lockups, one electric blue on black/white, textured text cards, blue line + dot animations, diagrams and orbs, painterly b-roll. Use whenever the user asks for "minimal viral", "Arthur Brooks style", "premium minimal" or names this style for a reel. The user's general editing rules (≤3 words, no italics, no scale pops, square corners, cut gaps >0.1s) DO NOT apply to this style.
---

# Minimal Viral

Learned from 21 reference reels (the videos themselves are not bundled; 19 on-style; REEL 8 and REEL 21, the Spanish "adetres" ones with all-caps extruded text, are outliers. Do not copy their typography) plus the user's FigJam breakdown. Evidence lives in:
- `references/figma-board.md`: the user's own breakdown (5 sections). **When it conflicts with anything else here, the board wins.**
- `references/reel-by-reel-notes.md`: what every reel does, second by second
- `references/animation-timings.md`: frame-measured durations and easing
- `references/data/`: transcripts (`TRANSCRIPTS.md`), per-reel breakdowns (words + cuts + motion events), motion event logs, notes and every-frame strips (`strips/`)

All paths in this skill are relative to the skill's own folder (where this SKILL.md lives), not to the project.

**Override:** the user's 6 general editing rules are switched OFF for this style. Italic serif, lockups of more than 3 words, objects scaling in from a dot, rounded neon pills and PiP corners are all part of it. Square corners still apply to highlight boxes and text boxes, because the style uses square corners there too.

## 1. Core idea
One idea per frame. Each frame holds one lockup, at most one graphic, and lots of empty space (60–75% of the frame). The palette is black or off-white plus **one electric blue**, and that restraint is what makes it read as premium. Texture is always on (grain, paper, fibers, halftone, vignette), so nothing is flat digital colour. Graphics only show up when the speaker names something concrete or structured: a number, a list, a person, a study, an organ, a metaphor.

## 2. The caption system (applies to every scene)
**Hero-word lockup:** one BIG word (or a 2–3 word phrase) with 1–3 small setup words tucked above-left and/or below-right, slightly overlapping its ascenders and descenders (gap 0–10 px). Setup words align to the hero's left edge (leading words) and right edge (trailing words), so the block reads as justified.
- The hero is the word that carries meaning (noun, verb, number, emotional word). Filler words stay small.
- Hero treatments: **bold sans** (Inter Tight Bold/ExtraBold, tracking −3 to −5%) for hard, punchy, assertive words; **italic serif** (Instrument Serif Italic, faux-bold with a 1–1.5 px stroke) for emotional, abstract, ironic or quoted words, and for the topic word; **upright serif** (Instrument Serif Regular) for neutral or reflective words and headlines.
- Setup words: Inter Tight Medium, ~1/3 of hero size, tracking −1%.
- Sizes at 1080×1920: hero 90–170 px (short words go bigger; on talking heads ~95–110 px), setup 30–44 px.
- Keep sentence punctuation (`people.` `marriage,` `“decide it.”`) and curly quotes. A trailing comma makes the frame feel mid-sentence and pulls you into the next one.
- Sentence case. All caps only for tiny labels (Inter Medium, +5–8% tracking).
- Never divide a quote, phrase or label with “·”, “-” or dots (e.g. “5 NOV · −4.4 %”). Break it into lines (“5 NOV” / “CAE 4.4 %”) or separate elements.

**Two talking-head caption modes** (mix them in one video):
1. *Lockup mode* (default): words build in place on their onsets. Each word appears at its final position with gaps left for words still to come. When the hero lands, the lockup is complete. The next phrase is a hard swap.
2. *Single-line karaoke mode* (calm stretches, quotes, lists): one line of 3–7 small/medium words (~44–50 px). Each word arrives grey (~40% white) and turns white over ~5 frames. Optionally a blue bar grows under or behind the words as they are spoken.

**Placement on a talking head:** in the empty area under the chin, on the chest or the mic, ~55–65% down the frame. Never over the face, never in the bottom 20%. The caption **lane jumps** with the framing: ~y 620–700 on tight close-ups (just under the chin), ~y 1000–1100 on medium/wide shots. Re-place it on every punch-in cut. On a speaker framed left, the stack can sit right of the face (x ~75%).
**Text behind the subject** (signature): on selected hero words and hook titles, the head or mic overlaps the letters (needs a person-segmentation matte; only when the user asks and the footage separates cleanly, otherwise keep the normal background: see `references/production-lessons.md`).
**Colour adapts:** white text with a soft shadow or glow on dark footage; charcoal, navy or blue text on bright skies and white shirts.

**Emphasis devices** (about one every 8–15 s):
- **Blue highlight box** (#0A5CFF / #1F6FFF, square corners) behind a white hero word (sans or italic serif). Reveal it with an L→R mask wipe (0.18–0.37 s) that clips box and text together. Variant: an *offset* box that is slightly misaligned, covers only part of the word, with letters spilling out (on light cards).
- **Blue quote box:** a small box holding a whole quote in white sans. The box fades in (0.3 s), then the text blurs in.
- **Blue underline/highlighter bar** growing word by word under a karaoke line.
- **Neon pill list:** dark translucent rounded boxes (#0B0F18, 1–2 px #2F8CFF outline with glow, the only rounded-corner element besides PiPs) holding small ALL-CAPS items. They stack one per spoken item; the active item glows and earlier ones dim.
- **Name card:** a real person cited gets their real photo plus the name in bold sans, with the first name (or the whole name) in a tight blue box. Keep the trailing comma.
- **Ghost text:** an upcoming or secondary word at ~25% pale blue (#BFD3FB), filled in when spoken.
- **Gradient text** (blue→pale blue) on a painting hero word, used rarely.

## 3. Hook (0–3 s)
Hook title card on the first shot, held 2.5–5 s with no entrance animation: a 2–3 line headline in the top 35–40%, left-aligned (x ~60 px). White Instrument Serif Regular plus the **key phrase in blue Instrument Serif Italic** (`#3A8DFF` on dark). Optional tiny ALL-CAPS 3-line subline under it. The speaker sits in the lower half, against a black → deep-navy radial glow behind the head (#000 → #0A2A5C). The title can run behind the head. It is a question or a list promise ("Four emotional profiles, *which one are you?*"). Lockup captions start at the same time in the lower band. The first spoken hero word often gets the blue box.
Alternatives: a cinematic b-roll or painting with a centred title stack (R1, R7), or a full illustration (R4, R5).

## 4. Scene types (the edit alternates between them)
| Type | When the script… | Recipe |
|---|---|---|
| **A. Talking head + lockup** | default | Punch-in jump cuts every ~2–4 s, alternating ~100% / ~125–135% with a slight reframe; hide jump cuts by changing framing. Split-screen (medium top / wide two-shot bottom) as an occasional layout change. |
| **B. Literal B-roll** | names a concrete scene, action or example | Cinematic stock or film clip that matches the hero word literally ("research" → man with papers). Hold 1–2 s, one lockup per clip. Grade: crushed blacks, desaturated, warm amber or cool teal, alternating so neighbours differ; 20–40% darkening behind the text, grain plus vignette. Text goes in the shot's empty area (sky ~15–30% from top, or chest level on portraits). Quoted examples in a list → rapid montage, one still per item. |
| **C. Painting** | spiritual, love, suffering, timeless, philosophical words | Oil or old-master (AI painterly) images with a warm varnish look. Devotional for pain/spirit, romantic for love, portraits/scholars for thinking. Text centred at 45–55% across the torso, often behind part of the figure. Slow push-in plus radial zoom blur; paper-tear reveal between paintings. |
| **D. Text card (pause)** | key statement, question, quote, transition with no good visual | Full-frame card with only the lockup, dead centre at 45–52%. Backgrounds rotate (the rotation is the rhythm): off-white with fibre texture, off-white with a ghosted halftone figure, crumpled paper, pale blue radial wash, flat electric blue with grain, azure, deep blue with vignette, royal blue with a ghosted portrait (8–12%), black with grain and dust. Mood follows the background: questions and inner thoughts go on black or deep blue; statements on flat blue or white; quiet lines in serif on light paper. Quotes get big bold quote marks bracketing the block. No dot, “·” or “-” separators between words: split the text into lines instead. Huge cropped hero word bleeding off an edge as an occasional accent. |
| **E. Blue line + dot (dark mode)** | a flow, a progression, a connection, a "journey" | Black bg (#000 edges, #161616 centre, grain). One thick blue bezier (14–20 px, glow 20–30 px, comet taper) bleeds in from an edge; a glowing white dot (36–44 px) rides it at the crest, directly above the lockup's centre, 40–70 px over the setup words. The line continues across cuts (one curve, camera pans along it). A light-mode version on off-white: flat blue 40–50 px or thin black 8–10 px. Sine wave with a riding dot, vertical helix with timeline nodes linking images. |
| **F. Diagram / chart** | numbers, "N types", comparisons, change over time, a study | Headline at the top (20–35%), object centred slightly below middle (50–60%), lots of empty space. **The count matches the concept** (2 ideas → 2 orbs, 3 parts → triangle or 3 spheres, 4 profiles → 2×2 quadrant, a list → ring). Chart kit: thin white axes with tiny caps labels, faint grid, a line drawn with a glowing blue dot leading while the camera follows the tip; dashed blue markers; glowing bars labelled inside; donut orbs (blue radial with a white core); glossy glass spheres with serif italic numerals; Venn bubbles; dial; dot-matrix grid with blue dots; orbit/constellation with labelled moons; neon scales. A recurring diagram returns and adds one item each time it comes back. |
| **G. Illustration / object** | an abstract idea or a body part (brain!) | One central object at 40–60% width: blue duotone silhouettes and stippled figures with concentric rings, a grey 3D brain with the region tinted blue, MRI/X-ray, holographic blue brain, head with the lid lifted off. Hand-drawn arrows plus italic serif labels. One-off off-palette alarm (red brain) at most once. |
| **H. Proof** | cites research, a book, a newsletter | Paper screenshot on white: the passage gets a yellow highlighter sweep while a small word above changes per spoken word; book covers float with a soft shadow; feathered photo cards; PiP video in a rounded (30–40 px) frame on black with a tiny label above. |
| **I. Chapter / numbered point** | "number one…", sections | Recurring chapter card: ice-blue radial glow, half-circle edge, thin grey arc, node dot, small blue `No.1` label, title in small caps (EXPECT **NERVES.**). Or the 2×2 / orbit chart revisited with the next item lit. |
| **J. CTA end** | last 3 s | Flat blue or white card: `Comment "KEYWORD"` in serif + a tiny line underneath ("below and I'll send you…"), held ~3 s. |

## 5. Placement against the script (where animations go)
- Every hard cut lands on a word onset (83% within 150 ms; aim ~1 frame before the word) and preferably on a clause start.
- Swap a lockup on every phrase (one hero per 2–6 words). The hero appears exactly on its own word onset.
- Talking head about 50–60% of the time. Leave it for a B-roll, painting or card **on the hero word of the phrase** and come back on the next clause. Cutaways last 1–2.5 s (story beats up to 5 s).
- Graphics enter on the word that names them ("four" → the 2×2 appears; "3 macronutrients" → spheres, then the box wipe lands on "macronutrients").
- A diagram builds in sync with enumerated speech: one element per spoken item (orb 1 on "one", orb 2 on "two").
- Emphasis box or blue hero on the single most important word of each beat (thesis word, the hook keyword, the punchline).
- Rhythm: several dark beats, then a light-mode break, then dark again. Background colour alternates card to card.
- Pace: talking-head-led reels about 20 cuts/min (median shot ~2.2 s); essay or voice-over reels about 45 cuts/min (~0.95 s).

## 6. Animation logic (feel: precise, soft, editorial; never bouncy)
Durations at 30 fps (see `references/animation-timings.md`):
- Caption swaps: **hard** on the onset frame. Setup words: in place, 0–2 f. Hero: 3–4 f fade plus blur 6→0 px. Karaoke: grey→white in 5 f.
- **Blur is the house transition:** footage→card is a 0.15 s gaussian blur-out then a cut; card→footage starts blurred and sharpens in 0.08 s. Text exits by blurring or smearing sideways over 4–5 f.
- Highlight box: L→R mask wipe 0.18–0.37 s, ease-out cubic, clipping box and text together.
- Lines: stroke draw-on 0.3 s ease-out (0.16,1,0.3,1), then hold. Scene wipe: the arc whips across in 0.2 s around an off-frame pivot with directional motion blur.
- Objects (orbs, dots, nodes): born from a point, scale 0→1 in 0.5 s ease-out quint, no overshoot, staggered 0.45 s.
- Elements sliding into place: ~60 px travel in 4 f with motion blur.
- Camera on graphics: slow continuous push or pan (follow the chart tip, pan along an orbit or petals ~0.8 s per stop). Stills get a 1.0→1.06 push, optionally with radial zoom blur.
- Glows breathe or flicker slightly; concentric rings pulse outward.
- Allowed transitions: hard cut (default), blur cut, line whip, paper tear, vertical split-strip slide (image sliced into 4 strips), colour wash flash (rare), mosaic/pixel dissolve (rare).
- Never: bounce, elastic, wobble, rotation pops, emoji, stickers, more than one accent colour.

## 7. Tokens
```
fonts   sans  Inter Tight 700/800 (hero), 500 (setup), Inter 500 caps +6% (labels)
        serif Instrument Serif 400 + Italic (faux-bold stroke 1–1.5px for heroes); Caveat for hand labels
blue    #0A5CFF electric (main) · #1F6FFF caption accent · #3A8DFF light/italic on dark · #2F8CFF glow
        #0B88F5 azure card · #0A63C8→#083A8F deep vignette · #1A4BFF royal/name card · #BFD3FB ghost
dark    #000 / #0E0E0E–#121212 grain · centre lift #161616–#1C1C1C · hook glow #0A2A5C
light   #F8F8F8–#FAFAFA off-white fibre · #EEEEEC paper · #DCE8FB pale wash edge · text #0A0A0A / #0B0D1A
neon    fill #0B0F18 · outline #2F8CFF
sizes   hero 90–170 · setup 30–44 · single-line 44–50 · labels 14–30 · quote marks 60–80 · CTA tiny 16–20
```

### 7b. Brand palette (when the edit is for a brand)
If `edit.json` has `"colors": "brand"` (EDITOR) or the user names a brand, read `brand/<brand>/brand.json` and swap the style's colours for the brand's `palette` roles. Keep everything else: structure, type sizes, layout, textures, motion. If `"colors": "style"`, keep this skill's palette and use the brand only for the logo and copy. Old brand.json files without `palette` have a free-form `colors` object: pick the closest role for each.
```
palette.primary    → the one electric blue (#0A5CFF and its family: caption accent, lines, dots, orbs, glows, name cards)
palette.secondary  → only where the style already uses a second blue tone (ghost/light blue, italic on dark). Missing → tints of primary
palette.dark       → black / near-black grain backgrounds (keep grain and centre lift, tinted toward dark)
palette.light      → off-white / paper cards (keep the fibre texture)
palette.text       → text on light. Text on dark stays white / off-white
```
Rules: it is still ONE accent colour; the restraint is the style. Build the deep vignettes and glows from primary (darker and lighter mixes). If primary is very light or low-saturation, use it on dark backgrounds and its darker mix on light ones. `typography.display` / `.body`, if set, replace Inter Tight / Inter (keep the serif for quotes unless the brand says otherwise). The logo (`logo.file` in the brand folder; copy it to `public/edits/<id>/`) goes only on the CTA / end card, small.

## 8. Workflow when the user asks for this style
Proven on 7 shipped reels (Natación, MAR LEADS, 3 Dólares, Gastar menos, Las parejas…). The detailed lessons behind each step are in `references/production-lessons.md`: read it before building.
1. **Transcript.** Word-level with millisecond timestamps (this skill's `scripts/transcribe.mjs` with whisper.cpp, `--model large-v3-turbo`, `--language es` for Spanish; if whisper.cpp is not installed, use any tool that gives word-level timestamps). Save `out/<slug>/words.json` plus a readable `transcript.md` (index, start–end ms, word). Flag words whisper may have misheard against the script and ask. Cut silences only if the user wants it (ask for the padding, e.g. 30 ms); some takes stay uncut.
2. **Phrases and heroes.** Split into phrases, pick each phrase's hero word and treatment (sans / italic / upright).
3. **Scene plan.** Assign a scene type (section 4) per phrase using section 5. Plan the background rotation and the emphasis boxes (one every 8–15 s). Each scene names the exact word range it covers.
4. **Planning page (before building, unless told to go straight to the build).** Publish an HTML page: the script with timestamps on the right, the recommended design per scene on the left, citing the reference reel and second. Show each reference as a short looping **video excerpt** (2–4 s, 360 px h264, muted, autoplay loop), not a still, so the motion is visible. Every scene gets Construir / Simplificar / Saltar buttons plus a notes box, and a "Copiar mis decisiones" button that copies all choices as text. List the open questions at the top (cited person's photo, b-roll source, music, CTA, misheard words).
5. **Decisions.** The user pastes their choices back. Save them in `out/<slug>/decisions.md`. If an asset is missing (their own photos, a logo), build everything else and ask only for that.
6. **Build** in Remotion (`src/reels/<slug>/Reel.tsx`), 1080×1920 @ 30 fps, timings from section 6, rules from `references/production-lessons.md`. Reuse the project's shared kit if it exists (lockup, karaoke line, card backgrounds, grain).
7. **Verify** by rendering frames at every scene boundary and at each card's first and last frame (this skill's `scripts/frame_strip.py`, needs `pip install opencv-python numpy`, or `remotion still`). Check overlaps, safe zones and descenders before showing anything.
8. **Render and export.** Normalize the audio, export the final with a descriptive title to the project's exports folder, and keep earlier versions (`… v2.mp4`). Revisions bump the version and list exactly what changed.
9. When the reel is done, run section 9.

## 9. Improving this skill (shared with the whole agency)
This skill is shared through the private GitHub repo `prodbydeka/agencia-skills` (plugin `minimal-viral`). Every user gets updates from there, so lessons that stay in one person's memory never reach the team.

**When to offer it:** at the end of a reel, or when the user explicitly asks, if during the session the user corrected or added something about *the style itself* that should apply to every future reel (a timing, a size, a colour, a placement rule, a new scene type, a mistake to avoid). Do not offer it for brand-specific choices, one-off client requests or personal taste that contradicts `references/figma-board.md`. Ask once, briefly: "¿Quieres que lo proponga como mejora de la skill para toda la agencia?" Only continue on a clear yes.

**How to propose (never edit `main` directly):**
1. Check `gh auth status` (the user must be logged in and have access to the repo; if `gh` is missing, tell the user to run `brew install gh` and `gh auth login --web`).
2. Clone into a temporary folder: `gh repo clone prodbydeka/agencia-skills <tmp>/agencia-skills`. Never edit the installed plugin copy under `~/.claude/plugins/`, it gets overwritten on update.
3. Create a branch `propuesta/<short-kebab-topic>`.
4. Edit only files under `plugins/minimal-viral/skills/minimal-viral/`. Make the smallest change that captures the lesson, in the same tone and format as the surrounding text, in the right section. Do not bump the version in `plugin.json` (the owner does that when merging).
5. Commit with a short message, push the branch, and open a pull request with `gh pr create --base main`. The PR description, in Spanish, says: what changed, why (what went wrong or better in which reel, with timestamps if possible), and who proposed it.
6. Give the user the PR link and tell them the owner (prodbydeka) reviews and approves it; the change reaches everyone after it is merged.

**If the user is the owner (`gh api user --jq .login` is `prodbydeka`):** still use a pull request unless they say to push straight to `main`; when merging, bump `version` in `plugins/minimal-viral/.claude-plugin/plugin.json`.
