---
name: yt-prem
description: The "YT PREM" editing style for long-form horizontal YouTube vlogs (16:9, 1920×1080), learned from Daniel Dalen's travel and business vlogs. Cinematic hand-held vlog with a warm, dark grade, lowercase white subtitles in a soft black box (bilingual when people speak Chinese), and one accent system: huge yellow ultra-condensed uppercase titles that mark WHEN (hours, days, time jumps) and WHERE (cities, places), plus the name split around the subject in the cold open. Also rounded film-window clips, vertical IG stories on black, screen recordings with a camera bubble, warm light-leak + white-flash transitions and a spoken outro. Use whenever the user asks for "YT PREM", "estilo YT PREM", "estilo Daniel Dalen", a long YouTube vlog / "vlog largo" in this style, or names this style. The user's general editing rules (≤3 words, no italics, no scale pops, square corners, cut gaps >0.1s) DO NOT apply to this style.
---

# YT PREM

Learned from 29 long-form vlogs by Daniel Dalen (YouTube, 11–67 min, average 27 min) with the SKILL CREATOR app (links in `references/reference-index.md`). The reference videos and the 232 screenshots are creator content and are NOT shipped; the FigJam board shows them. Evidence in this skill folder:
- `references/figma-board.md`: the 13 categories with what makes them up, fonts, colours, sizes and patterns, measured on 1920×1080. **When it conflicts with anything else here, the board wins.** FigJam board: https://www.figma.com/board/5TtJzZaKQuVwQHLN7k6MAN/YT-PREM
- `references/estructura.md`: the script structure (7 beats, hooks, writing rules, CTA).
- `references/animation-timings.md`: entries and transitions measured at 30 fps, plus pacing.
- `references/video-by-video-notes.md`: every reference with its pacing and the edit moments picked for the screenshots (open the YouTube link at that second to see it).
- Remotion kit: `kit/yp.tsx` + `kit/Demo.tsx` (copied into the project in §0): fonts, tokens, `Subtitle`, `Title`, `SplitTitle`, `Label`, `SerifNote`, `RoundedWindow`, `VerticalClip`, `ScreenWithCam`, `LeakFlash`, `Grade`. Demo composition: `YtPremDemo` (1920×1080, 30 fps).
- If the `minimal-viral` plugin is installed, its `references/production-lessons.md` has general production rules (audio, onsets, export) that also apply here.

**Override:** the user's 6 general editing rules are OFF for this style. Subtitles are full spoken sentences, the window clip has rounded corners, and the subtitle box has a small radius. What stays: no bounce, no scale pops, and pauses are cut tight in talking segments (but this is a vlog: keep the ambient moments that carry the place).

## 0. Setup in a project (first time only)
1. Copy `kit/yp.tsx` and `kit/Demo.tsx` from this skill folder into the Remotion project at `src/reels/yt-prem-kit/`.
2. Make sure `@remotion/google-fonts` is installed (`npm i @remotion/google-fonts`). All fonts are free Google Fonts (Anton, Montserrat, Noto Sans SC, Noto Serif): nothing else to copy.
3. Register `YtPremDemo` from `src/reels/yt-prem-kit/Demo.tsx` in `src/Root.tsx` (1920×1080, 30 fps, `DEMO_DURATION` frames) and render one still to confirm the fonts load.

## 1. Core idea
**The edit is a clock and a map.** The footage carries the story (hand-held, wide lens, warm and dark). Text has only two jobs and never mixes them:
1. **Subtitles** say everything that is spoken, verbatim, small, bottom centre.
2. **Yellow titles** say *when* (8AM, NEXT MORNING, ONE WEEK LATER) and *where* (SHENZHEN, 广州, KITE BEACH), plus the name in the cold open. They never repeat or summarise what is said.

No icons, arrows, cards, counters or diagrams. One accent colour. If you feel like adding a graphic, add a time or a place instead.

## 2. Type and colour (measured)
- **Titles:** ultra-condensed heavy grotesque, ALWAYS UPPERCASE (Druk Condensed-like). Kit font: **Anton** (`TITLE`). Colour **#F8CD0A**, no box, no stroke, no shadow, edge only slightly soft (`blur(0.6px)`).
  - Cap heights on 1080: **small 84 px** (labels, dates, time jumps), **normal 188 px** (most titles), **big 226 px** (centred hero: NEXT MORNING, SATURDAY, 7AM). The kit converts cap height to font size (`TITLE_CAP`, measured ratio 0.868).
  - Chinese/Arabic place names in a black-weight sans (`CJK`, Noto Sans SC), same colour and size.
- **Subtitles:** medium-weight geometric sans in lowercase (Proxima Nova-like). Kit font: **Montserrat Medium** (`SUB`), 30 px, white on a black 50% box with ~6 px radius, one line per sentence, box bottom at ~87–93% of the height. Bilingual: Chinese box above, English box below, 6 px apart. Another speaker: `name: text`.
- **Red variant (rare):** #E50007, same condensed face for names or a serif (`SERIF`, Noto Serif) in lowercase with a full stop ("12h later.", "thx, people"). Use it for a whole video, never mixed with yellow.
- **Grade:** warm and dark, crushed blacks, amber mids, light vignette (`Grade`). Night: bokeh, neon. A red-lit room for monologues and outros.

## 3. Where titles go (three fixed spots)
- **Bottom-left:** block bottom at ~91% of the height, x ≈ 5–8%. The default for hours and places.
- **Centre:** block in 41–58% of the height. Hero moments (place arrival, NEXT MORNING, DAY ONE).
- **Top-left:** 11–28% of the height. When the subject or action fills the bottom.
- **Split name (cold open):** 'DANIEL' at x ≈ 5% and 'DALEN' at x ≈ 95%, vertically centred, the subject in the gap (`SplitTitle`). A second line under the left word works ('IN HONG').
- **Stacked:** 2–4 lines at the left, ~10 px between lines ('BACK / IN / HONG KONG', 'DANIEL / DALEN / IN / BERLIN').
- Titles go on the side away from the face; the subtitle can stay underneath.

## 4. Motion (measured at 30 fps)
- **Titles enter hard on a cut** and leave hard on a cut. No fade, blur, scale or slide. Hold 1.5–3 s, even across a cut inside the block.
- **Arrivals** (new city, new day): warm light leak 4 f → white flash 4 f → cut to the new shot with its title already on (`LeakFlash`). Flash-only variant for smaller changes. 2–4 per video, only between scenes.
- **Word-by-word builds:** one word per shot, the next word lands on the next cut (~1–2.5 s each), earlier words stay ('IN' → 'IN BALI').
- **Local language first:** '午饭' for one shot, then 'LUNCH' on the next cut in the same spot.
- **Subtitles:** in and out with the speech, sentence by sentence.

## 5. Devices by category (details in figma-board.md)
- **01 Subtitles:** every spoken sentence; bilingual for Chinese; speaker prefix for others.
- **05 Text animations:** only the word-by-word build above.
- **07 Intro titles:** first 2–10 s; name split around the subject, or a stacked "where am I" line; often inside the rounded window.
- **08 Places:** big place title on the establishing shot of every new city or venue; small labels bottom-left to explain a jump or introduce someone ('POST TRAINING LUNCH', 'PODCAST WITH …', 'LENS FACTORY').
- **10 Chapters:** the hour opens every block of the day ('8AM', '11:30AM', 'POST LUNCH', 'NEXT MORNING', 'ONE WEEK LATER'). The most used device: ~1–2 per minute on busy days.
- **11 Transitions:** leak + flash, flash only, or a real whip pan. Everything else is a hard cut.
- **12 Look / 13 Camera:** wide-lens selfie close to the face, rear-seat car shots, driver POV, top-down desk, hands inserts, silhouettes against skylines. A-roll seated only for lessons and outros.
- **14 Outro:** spoken and subtitled ("and I'll see you guys in the next one"); no designed end screen. Hard cut after the goodbye.
- **15 Rounded window:** black frame ~28/24/42 px with ~45 px radius (`RoundedWindow`); for intros, arrivals and short stretches (2–5 s), titles can sit over the frame. Variant 4:3.
- **16 Vertical clips:** IG stories / phone clips 9:16 centred on black (`VerticalClip`); the hour can sit outside the clip.
- **17 Screens:** screen recording at ~80% width with a camera bubble in a bottom corner (`ScreenWithCam`), or real monitor shots; only in business segments.
- **18 Red variant:** see §2.

## 6. Structure (details in estructura.md)
Cold open with music in the middle of a scene (3%) → where I am, what time it is and what's coming (5%) → blocks of the day, each opened by its hour (62%) → one seated lesson drawn from what just happened (12%) → proof from the business (8%) → night recap and tomorrow's plan (6%) → "that said, I'm gonna end the video here", thanks, comments, "see you guys in the next one" (4%). Mark every change of time or place in the script: that is where a yellow title goes.

## 7. Workflow for a new video
1. Confirm the brand and that the user wants YT PREM. Long-form 16:9 at 1920×1080, 30 fps.
2. Transcribe with whisper (word timings). Build the subtitle track sentence by sentence, lowercase, verbatim; translate other languages into a second line.
3. Make the time/place list: for each block, its hour or moment and its place. Use what the speaker says ("it's about 8 a.m. right now", "we're in Shenzhen") and the footage.
4. Cut the blocks; put each title on the first shot of its block (hard in on the cut). Arrivals get `LeakFlash`.
5. Cold open: 20–45 s of the best moment with music, then the name split or the stacked "where am I" title.
6. Apply `Grade`, check that every title sits away from the face and does not cover the subtitle.
7. Render, check stills at the title moments against the FigJam board (same category), and export with a descriptive title.

## 8. Never
- Icons, arrows, cards, counters, diagrams, emoji, coloured boxes, karaoke captions.
- Fading, blurring, sliding or scaling titles in or out.
- Yellow and red in the same video. A second accent colour.
- Titles that repeat the speech. Subtitles that summarise it.
- A designed end screen.

## 9. Improving this skill (shared with the whole agency)
This skill is shared through the private GitHub repo `prodbydeka/agencia-skills` (plugin `yt-prem`). Every user gets updates from there, so lessons that stay in one person's memory never reach the team.

**When to offer it:** at the end of a video, or when the user explicitly asks, if during the session the user corrected or added something about *the style itself* that should apply to every future video (a timing, a size, a colour, a placement rule, a new scene type, a mistake to avoid). Do not offer it for brand-specific choices, one-off client requests or personal taste that contradicts `references/figma-board.md`. Ask once, briefly: "¿Quieres que lo proponga como mejora de la skill para toda la agencia?" Only continue on a clear yes.

**How to propose (never edit `main` directly):**
1. Check `gh auth status` (the user must be logged in and have access to the repo; if `gh` is missing, tell the user to run `brew install gh` and `gh auth login --web`).
2. Clone into a temporary folder: `gh repo clone prodbydeka/agencia-skills <tmp>/agencia-skills`. Never edit the installed plugin copy under `~/.claude/plugins/`, it gets overwritten on update.
3. Create a branch `propuesta/<short-kebab-topic>`.
4. Edit only files under `plugins/yt-prem/skills/yt-prem/`. Make the smallest change that captures the lesson, in the same tone and format as the surrounding text, in the right section. Do not bump the version in `plugin.json` (the owner does that when merging).
5. Commit with a short message, push the branch, and open a pull request with `gh pr create --base main`. The PR description, in Spanish, says: what changed, why (what went wrong or better in which video, with timestamps if possible), and who proposed it.
6. Give the user the PR link and tell them the owner (prodbydeka) reviews and approves it; the change reaches everyone after it is merged.

**If the user is the owner (`gh api user --jq .login` is `prodbydeka`):** still use a pull request unless they say to push straight to `main`; when merging, bump `version` in `plugins/yt-prem/.claude-plugin/plugin.json`.
