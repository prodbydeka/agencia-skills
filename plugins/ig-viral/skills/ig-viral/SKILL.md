---
name: ig-viral
description: The "IG VIRAL" editing style, learned from @josephswork. A dynamic, product-demo feel for creator and education reels. Karaoke captions that mix Creato Display with Apple Garamond Italic, floating UI proof cards, blue and cream split panels, full-screen blue/cream text cards, UI screenshots as b-roll, diagrams that build piece by piece, money counters, diamond chapter markers, blur transitions and a typed "Comment X" CTA. Use whenever the user asks for "IG viral", "estilo IG viral", "estilo Joseph", "josephswork style", or names this style for a reel. The user's general editing rules (≤3 words, no italics, no scale pops, square corners, cut gaps >0.1s) DO NOT apply to this style.
---

# IG VIRAL

Learned from 13 reference reels by @josephswork, plus the 12-section breakdown in the owner's FigJam board "JOSEPH IG". Evidence (paths relative to this skill folder):
- `references/figma-board.md`: the 12 categories (what makes them up, fonts, colours, sizes and patterns). **When it conflicts with anything else here, the board wins.**
- `references/reel-by-reel-notes.md`: what every reel does, second by second.
- `references/animation-timings.md`: durations and easing measured at 30 fps.
- `references/reference-index.md`: the best example of each device (reel @ second) and the original Instagram links.
- `kit/iv.tsx` + `kit/Demo.tsx`: the shared Remotion kit (fonts, backgrounds, karaoke caption, cards, split panel, diamond, counter, countdown, comment bar, blur helpers). See §0 to install it in a project.
- `assets/fonts/`: Creato Display (SIL OFL, redistributable).
- The reference videos and screenshots are **not** shipped (they are the creator's content). The owner's project has them in `IG REFERENCES/` (`1.mp4`–`13.mp4`, `screenshots/`). If that folder exists in the current project, use it; otherwise work from the notes, or watch the reels on Instagram from the links in `references/reference-index.md`.
- General production rules (safe zones, onsets, audio, export) and the transcription script live in the sibling plugin **minimal-viral** (`/plugin install minimal-viral@agencia-skills`): its `references/production-lessons.md` and `scripts/transcribe.mjs`. If it isn't installed, follow the rules summarized in §8.

**Override:** the user's 6 general editing rules are switched OFF for this style. Italic serif, lines longer than 3 words, rounded corners (cards, phones, buttons) and soft scale-ins on cards are all part of it. Two things stay the same: there are still no bounce or elastic pops, and gaps are still cut tight.

## 0. Setup in a project (first time only)
1. Copy `kit/iv.tsx` and `kit/Demo.tsx` from this skill folder into the Remotion project at `src/reels/ig-viral-kit/`.
2. Copy `assets/fonts/*` into `public/fonts/ig-viral/`.
3. **Apple Garamond** (the secondary font) can't be shipped because of Apple's licence. If the user has it installed (`~/Library/Fonts/AppleGaramond*.ttf`), copy `AppleGaramond-Italic.ttf`, `AppleGaramond.ttf` and `AppleGaramond-BoldItalic.ttf` into `public/fonts/ig-viral/`. Otherwise the kit automatically uses **EB Garamond** (Google Fonts), which looks very close.
4. Make sure `@remotion/google-fonts` is installed (`npm i @remotion/google-fonts`), then register `IgViralDemo` from `src/reels/ig-viral-kit/Demo.tsx` in `src/Root.tsx` (1080×1920, 30 fps, `DEMO_DURATION` frames) and render one still to confirm fonts load.

## 1. Core idea
**Show, don't just say.** Every concrete noun the speaker says (a price, an app, a tool, a person, a number, a result) appears on screen as a real object at that moment: a UI card, an icon, a screenshot or a counter. The face is the anchor, but it is rarely alone for more than ~2–3 s. The look is a clean product launch (Apple / SaaS): three background worlds (dark studio, blue light-ray gradient, cream paper), white UI cards with big radii and soft shadows, one blue, green only for money and red only for urgency. The motion is fast but smooth: fades with blur, short slides, slow camera pushes. Nothing bounces.

## 2. The caption system (applies to every talking-head shot)
**Karaoke two-liner:** 1–2 centred lines, max ~8 words on screen. The whole phrase is laid out at once, unspoken words show at ~30–35% white, and each word lights to 100% white on its onset over 3–4 f. When the phrase is done it blurs out (3–4 f) and the next one is laid out.
- Line 1 sets up and line 2 lands. The landing word gets the treatment.
- **Two fonts, three voices:**
  - small words: Creato Display Regular/Medium, ~30–34 px;
  - **key word**: Creato Display Bold, 1.3–1.6× bigger (~45–56 px), for numbers, names and hard nouns ("**$282,000**", "**Claude**", "**9-to-5**");
  - *feeling word*: Apple Garamond Italic, the same size as the bold or slightly bigger, for emotional, abstract or "ironic" words and adjectives (*forever*, *Master*, *Style*, *Scared*, *Premium*, *Truth*).
  - Usually there is one bold and one italic per phrase. Never two italics side by side.
- Sentence case, keep the punctuation. Quotes go in straight double quotes in bold ("Ultimate Editors").
- **Placement:** centred, at ~58–65% of the height (chest level, y ≈ 1120–1250 of 1920), never in the bottom 20%. When a card sits under it, the caption moves up a little so caption plus card form one block.
- **Colour:** white #FFFFFF with only a soft shadow (0 2px 18px rgba(0,0,0,.45)). Accent variant on a navy/black studio: the italic word in electric blue #2F6BFF (reel 13).
- **Emphasis devices** (one every ~8–12 s):
  - **red hand-drawn circle or underline** (#E5484D) around a deadline or "forever"/"never"; the stroke draws on over 0.3–0.5 s, after the word appears;
  - **strikethrough + curved arrow**: an old value is struck in red and an arrow curves to the new value, which turns green with particles;
  - **text behind the head**: a huge word at the top of the frame with the person in front ("Don't … it", "*never* opened"). It needs a person matte, so only do it when the user asks and the footage separates cleanly (see production-lessons);
  - **ghost word behind the chapter diamond**: the chapter word, huge and blurred at ~20%, sits behind the caption.

## 3. Hook (0–3 s)
The hook is spoken straight to camera with the first proof object already on screen. There is no title card. Patterns from the refs:
- **Money counter** cold open: a big number counts up from ~$80k to the final figure over ~1.5–2 s, turns mint green with glow and particles, then the caption explains it ("$282,000 / Is how much *Editors* have generated").
- **Claim + proof card**: "My last *Five* YouTube videos have been completely edited by **Claude**" with the app icon popping in under it.
- **"I'm about to make you a *Master* at design in under **60 seconds**"**, followed by a countdown circle that runs for the whole reel.
- **Phone mockup of the reel itself** with live comments, on blue ("See these edits *over here?*").
- The hook usually ends with a promise word in italic (*Truth*, *Master*, *forever*), and a blue split panel or full blue card arrives within the first 4–7 s.

## 4. Scene types (the edit alternates between them)
| Type | When the script… | Recipe |
|---|---|---|
| **A. Talking head + karaoke** | default, ~40–50% of runtime | Studio-dark footage with shallow DOF. Hard cuts every 1.5–3 s that alternate a tight and a medium framing (slight reframe) to hide jump cuts. Caption system from §2. |
| **B. Talking head + overlay card** | names a product, price, app, person, tool, result | One card or one row of icons under the caption: app icon tile, price card, YouTube thumbnail, avatar circle + name, Stripe notifications, a DM bubble, a B&W video inset, a course card with a BONUS badge, a row of 3 example thumbnails. The card enters on the noun's onset (fade + blur + 0.92→1 scale, ~6 f) and leaves with a blur. |
| **C. Split screen** | explains something visual but the face should stay | The top ~42% becomes a blue-ray or cream panel that slides down from the top and pushes the footage down. It holds one object + headline ("Editing a video is like *building* software", "**458** animations studied", raw → pretty arrow). 2–4 s. |
| **D. Full-screen text card** | a punchline, a question, a deadline, a list header | Blue-ray or cream background with only text: word-by-word hard swaps for a dramatic question ("So does / that / editing / is / officially / *dead?*"); a deadline line with a big number + italic + red circle ("There's around **2 weeks** left, then it closes *forever*"); a list header ("*First,*", "*Third,* you get the"); a giant hero ("**GOOD** enough."). |
| **E. UI b-roll** | proof, process, "here's how I did it" | Real screens: a Claude prompt typing with a cursor, a YouTube channel, IG and X profiles, a PDF or doc, community posts, Stripe, a phone mockup, a 3D carousel of course cards, a giant wall of reels. A headline sits at the top (10–20%), the UI is centred at 75–90% width, and the camera does Screen-Studio pushes to the cursor or number. |
| **F. Diagram** | a concept, a rule, a comparison, a list of parts | A cream background is the default. One diagram builds piece by piece: colour swatches, the 60-30-10 rule with leader lines, a thirds grid, a node tree, an orbit of bubbles around an avatar, a growth curve, a garage vs showroom comparison, an annotated poster, a logo cloud. Every abstract word becomes an object. |
| **G. Numbers** | a figure, a percentage, a price, a time limit | A count-up that ends green, a progress ring, a countdown circle, a stopwatch, a bank balance card, a price dropping. |
| **H. Chapter marker** | "number one…", "step 2", "principle 3" | A blue diamond with a numeral, left of the caption, plus a tiny caps eyebrow (STEP 1 / PRINCIPLE 2) and a bold title. Variants: a 1—2—3 stepper (for a spoken process, e.g. shake / pour / taste over b-roll, put it at the top, y≈300, with PASO N eyebrow + bold title: it doubles as the caption, so drop the karaoke there; end with all steps ticked), square 1 2 3 badges, a vertical timeline "Step One/Two/Three" on cream, a diamond zig-zag "THE SECRET … *Strategy*". |
| **I. CTA** | the last 3–5 s | "Comment down the word *X*" + an IG comment bar where the word types in and is sent. Sales variant: course card + a "$299 · Get Lifetime Access" bar with the cursor clicking. |

**Script skeleton the refs follow** (use it when writing or planning): hook with a number or bold claim → "here's the truth / here's how" → 3 numbered steps or principles, each with one proof object → social proof (posts, payments, profiles) → urgency (days left, closes *forever*) → typed comment CTA. 50–65 s, ~3.3 words/s.

## 5. Placement against the script
- Cuts land on word onsets (aim 1–2 f before). Phrase swaps follow the speech: one phrase every ~1.5–2.5 s.
- **The noun rule:** each card, icon, number or screenshot enters on the onset of the word that names it, and leaves at the end of the clause (or when the next object replaces it). One object family at a time.
- Leave the face (split, full card, UI b-roll, diagram) on the phrase that explains or proves. Come back for opinions, transitions and the CTA. Cutaways last 2–5 s (UI walkthroughs up to 8 s with continuous camera moves).
- Diagrams build in sync with enumerations: one element per spoken item, and the label appears with its element.
- Word-by-word cards and swaps start on the real onset of the first word: whisper often stamps short function words ("o", "y") 2–3 f late, so start ~2 f earlier or the word is clipped.
- Urgency beat (red circle + "forever") right before the CTA; a countdown, if used, reaches 0 at the CTA.
- Rhythm: dark → blue → dark → cream → dark. Don't run two full blue cards back to back; use a dark talking head in between. Something on screen changes at least every ~2 s.

## 6. Animation logic (feel: fast, smooth, product launch; never bouncy)
At 30 fps (details in `references/animation-timings.md`):
- Karaoke light-up: grey (30–35%) → white in 3–4 f, linear. Phrase out: blur 0→8 px + fade over 3–4 f.
- Cards, icons and panels in: opacity 0→1, blur 10→0 px, scale 0.92→1 (or a 40–60 px slide) over 5–7 f, ease-out (0.16,1,0.3,1). Out: blur + fade over 4–5 f.
- Split panel: slides down from the top over ~10–12 f, ease-out, with motion blur; the footage blurs ~15 px and shifts down while the panel enters.
- **Blur is the house transition:** footage → card is a 3–5 f blur-out then a cut; card → footage cuts to heavily blurred footage that sharpens over 6–9 f.
- Full-screen word-by-word: hard swaps on onsets, no animation.
- Count-up: ~1.5–2 s, ease-out (fast then slowing), and the number fades in from blur over the first 6 f. On arrival it colour-shifts to mint green with a glow and a burst of 10–20 small green particles over ~10 f.
- Hand-drawn strokes (circle, strike, arrow): draw-on over 5–12 f, ease-in-out, staggered ~5 f.
- Diagram pieces: 8–15 f each, ease-out, one per keyword. The camera pushes in slowly (~5–10%) across the whole build. A real macOS cursor may "place" pieces.
- UI b-roll camera: Screen-Studio style eased zoom/pan (ease-in-out, 15–25 f per move) to the cursor, number or button. Card walls drift in parallax.
- Zoom-out into a phone: the footage scales 100% → ~45% inside a rounded phone frame over ~15–20 f, ease-in-out, and a wall of reels appears around it.
- Typing (prompt, comment): ~10–15 chars/s, with a blinking caret; the send button gets pressed (scale 0.95 → 1 in 4 f).
- Never: bounce, elastic, rotation pops, emoji, stickers, cheesy template wipes, pure black transitions.

## 7. Tokens
```
fonts   primary  Creato Display 400/500/700/800/900 (SIL OFL; shipped in assets/fonts → public/fonts/ig-viral/)
        serif    Apple Garamond Italic if available, otherwise EB Garamond Italic (automatic fallback in the kit)
        UI       SF Pro / Inter 400–600 inside cards; caps eyebrows Creato 500 +10% tracking
dark    studio #04070D–#131011 with a blue rim light; vignette
blue bg gradient #61A0DF (top/light rays) → #307FCD (mid) → #2163AC (edges) + soft vertical light rays
cream   #F4F3EF / #F2F0EC with a faint grid or paper texture and a soft vignette
text    white #FFFFFF · unspoken words white @ 30–35% · on cream ink #111827 / navy #0F1B2D
accent  blue #2F6BFF (italic on dark) · #3B6FD8 (italic on cream) · UI button #2F80ED / #3B82F6
money   mint #6EE7B7 glow → #22C55E · urgency red #E5484D · chapter diamond #1E88E5 → #4FC3F7
cards   white #FFFFFF, radius 24–32, shadow 0 20px 60px rgba(0,0,0,.25) · dark glass #1A1D24 @ 85%, 1px rgba(255,255,255,.08)
course  black → purple #6D28D9 → gold bottom glow ("$2,000/mo Editor Blueprint") · red #B91C1C ("AI Editing Fundamentals")
sizes   small words 30–34 · key 45–56 · full-card text 30–40, hero 70–90, giant 220–260 · numbers 70–110
        eyebrow 12–14 caps · card width 55–75% · UI b-roll 75–90% · diamond 45–55 · countdown 56–64
```

### 7b. Brand palette (when the edit is for a brand)
If `edit.json` has `"colors": "brand"` (EDITOR) or the user names a brand, read `brand/<brand>/brand.json` and swap the style's colours for the brand's `palette` roles. Keep everything else: structure, type sizes, layout, textures, motion. Italic accent words over footage need the most contrast: if `primary` is mid-tone (orange, red), use a lighter warm tint of it (e.g. amber #F39C12 for an orange brand) for the italic on video, and the full primary on cards and panels. If `"colors": "style"`, keep this skill's palette and use the brand only for the logo and copy. Old brand.json files without `palette` have a free-form `colors` object: pick the closest role for each.
```
palette.primary    → accent blue (#2F6BFF / #3B6FD8 italic accent, UI button, diamond, highlight)
palette.secondary  → second accent (money mint/green, chips, counters). Missing → a lighter tint of primary
palette.dark       → dark studio / dark glass cards / navy. Blue gradient panels → a gradient built from primary (light top → darker edges)
palette.light      → cream panels and cream cards (keep the paper texture and vignette)
palette.text       → ink / navy text on light. Text on dark stays white
```
Rules: keep urgency red only for "wrong / no" moments. Check contrast: if primary on dark or on light is under ~3:1, use the darker/lighter variant of primary for that surface. `typography.display` / `.body`, if set, replace Creato Display (keep the Garamond italic accent word unless the brand says otherwise). The logo (`logo.file` in the brand folder; copy it to `public/edits/<id>/`) goes on the CTA / end card and, small, on full-screen cards; never over the face.

## 8. Workflow when the user asks for this style
1. **Transcript.** Word-level with millisecond timestamps (the minimal-viral plugin's `scripts/transcribe.mjs`, or the project's own, `--model large-v3-turbo`, `--language es` for Spanish). When cutting silences, keep ~30 ms of padding inside phrases but **~200 ms of tail after sentence-final words** (a period), or the natural decay of the voice sounds clipped. Save `out/<slug>/words.json` plus a readable `transcript.md`. Flag words that may be misheard and ask about them.
2. **Phrases and treatment.** Split into 1–2-line phrases (≤8 words). Mark the bold word and the italic word in each one.
3. **Noun pass.** List every concrete noun, number, product, person and result → assign it an object (card, icon, screenshot, counter, diagram). This is the heart of the style. Note which assets are needed (screenshots of the user's own apps, profiles, payments, thumbnails, product cards) and which can be built in code.
4. **Scene plan.** Assign a scene type (§4) per phrase using §5. Plan the background rhythm, the chapter markers, one urgency beat and the CTA keyword.
5. **Planning page (before building, unless told to go straight to the build).** Publish an HTML page: the script with timestamps on the right and the recommended design per scene on the left, each citing a reference reel and second, shown as a short looping **video excerpt** (2–4 s, 360 px h264, muted, autoplay loop) cut from `IG REFERENCES/N.mp4` when the project has it (otherwise use stills or describe the reference with its reel + second and IG link). Every scene gets Construir / Simplificar / Saltar buttons plus a notes box, and a "Copiar mis decisiones" button. List the open questions at the top (assets to capture, CTA word, product price, music). Before asking about music, listen: client videos that come already edited often carry their own music; then keep it as is and add only soft SFX.
6. **Decisions.** Save the user's choices in `out/<slug>/decisions.md`. Build everything that doesn't need a missing asset, and ask only for the missing ones (screen recordings, their own profile screenshots).
7. **Build** in Remotion (`src/reels/<slug>/Reel.tsx`), 1080×1920 @ 30 fps, using `src/reels/ig-viral-kit/iv.tsx` (see §0). If the reel is for a brand, swap the palette for the brand's colours but keep the structure, type system and motion. Screen recordings go in `public/screen-recordings/`.
8. **Verify** by rendering stills at every scene boundary and at each card's first and last frame. Check caption–card overlaps, the safe zone (y 250–1480), and that each object lands on its noun.
9. **Render and export.** Normalize to -14 LUFS / -1.5 dBTP at 48 kHz, export flat into `EXPORTS/` with a descriptive title, and keep earlier versions as `… v2`.

## 9. Improving this skill (shared with the whole agency)
This skill is shared through the private GitHub repo `prodbydeka/agencia-skills` (plugin `ig-viral`). Every user gets updates from there, so lessons that stay in one person's memory never reach the team.

**When to offer it:** at the end of a reel, or when the user explicitly asks, if during the session the user corrected or added something about *the style itself* that should apply to every future reel (a timing, a size, a colour, a placement rule, a new scene type, a mistake to avoid). Do not offer it for brand-specific choices, one-off client requests or personal taste that contradicts `references/figma-board.md`. Ask once, briefly: "¿Quieres que lo proponga como mejora de la skill para toda la agencia?" Only continue on a clear yes.

**How to propose (never edit `main` directly):**
1. Check `gh auth status` (the user must be logged in and have access to the repo; if `gh` is missing, tell the user to run `brew install gh` and `gh auth login --web`).
2. Clone into a temporary folder: `gh repo clone prodbydeka/agencia-skills <tmp>/agencia-skills`. Never edit the installed plugin copy under `~/.claude/plugins/`, it gets overwritten on update.
3. Create a branch `propuesta/<short-kebab-topic>`.
4. Edit only files under `plugins/ig-viral/skills/ig-viral/`. Make the smallest change that captures the lesson, in the same tone and format as the surrounding text, in the right section. Do not bump the version in `plugin.json` (the owner does that when merging).
5. Commit with a short message, push the branch, and open a pull request with `gh pr create --base main`. The PR description, in Spanish, says: what changed, why (what went wrong or better in which reel, with timestamps if possible), and who proposed it.
6. Give the user the PR link and tell them the owner (prodbydeka) reviews and approves it; the change reaches everyone after it is merged.

**If the user is the owner (`gh api user --jq .login` is `prodbydeka`):** still use a pull request unless they say to push straight to `main`; when merging, bump `version` in `plugins/ig-viral/.claude-plugin/plugin.json`.
