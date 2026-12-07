---
name: skill-creator-app
description: Run the AI steps of the local SKILL CREATOR app (skill-creator/, http://localhost:5190) that turns a reference creator (Instagram, TikTok or YouTube, vertical or long-form) or the user's own edited videos (material propio, a local folder) into a categorized editing-style breakdown, a script structure, an editing skill, and new scripts (SCRIPT CREATOR). Use when the user pastes "Corre SKILL CREATOR, paso ..., proyecto ..." (pasos "escanear perfil", "elegir videos", "screenshots", "describir categorías", "estructura de guion", "crear skill", "figjam"), "Corre SCRIPT CREATOR, guion ..." / "revisar guion ...", asks to test/publish a skill made from a SKILL CREATOR project, or asks to install, open, update or check ("revisa la instalación") SKILL CREATOR.
---

# SKILL CREATOR: the AI steps

Shared through the agency marketplace (plugin `skill-creator`). Each person runs their own copy of the app on their own Mac, and their own Claude Code does the AI steps: no API key, nothing public. Paths below are relative to the user's video project (the folder that holds `skill-creator/`), unless they say "this skill folder".

## 0. Install, open and update

**Install (first time in a project).** Copy everything in this skill folder's `app/` into `<project>/skill-creator/` (create it). Then:
1. Add to the project's `.gitignore`: `skill-creator/projects/`, `skill-creator/scripts/`, `skill-creator/edits/`, `skill-creator/.data/`, `skill-creator/config.local.json`, `public/edits/`.
2. Run the install check: `python3 skill-creator/py/sc.py doctor` (prints JSON). For every check with `"ok": false`, show the user its `fix` command and offer to run it; installing software needs their yes. Typical gaps: `pip install --user pillow yt-dlp`, `brew install ffmpeg`, whisper.cpp + model (build it, or point `WHISPER_DIR` / `"whisperDir"` in `skill-creator/config.local.json` to an existing checkout; the minimal-viral plugin uses the same whisper.cpp). Re-run until it says `"ok": true`.
3. Open it. In the Claude desktop app, add this to `.claude/launch.json` (create the file if needed, keep other entries) and use `preview_start` with name `skill-creator`:
   `{"name": "skill-creator", "runtimeExecutable": "<output of: which node>", "runtimeArgs": ["skill-creator/server.mjs"], "port": 5190}`.
   In a terminal: `node skill-creator/server.mjs`, then open http://localhost:5190. The app shows a red "Instalación" card while something is missing.

**Update.** If `skill-creator/VERSION` is older than this skill folder's `app/VERSION`, copy `app/` over `skill-creator/` again. Only code is replaced; never touch `skill-creator/projects/`, `scripts/`, `edits/`, `.data/` or `config.local.json` (the user's data). Restart the app (stop its `py/sc.py` / `py/editor.py` workers too, or a step can run twice).

**Team brands.** `app/brands/<slug>/` carries the agency's brands (brand.json, logos, guiones, business context). On start the app copies them into the project's `brand/` folder: new files are added and files changed locally are never overwritten (`brand/<slug>/.bundled.json`). They then show up in EDITOR and SCRIPT CREATOR. Users also create and edit brands in the app (**Marcas**, `#/brands`): name, palette roles, logo (`brand/<slug>/logo.<ext>`), fonts, voice, offer, CTA and context, all saved to `brand/<slug>/brand.json`. The owner refreshes them with `zsh skill-creator/mac/bundle-brands.sh <plugin>/skills/skill-creator-app/app` before a release.

**EDITOR (raw footage → finished edit with a style skill).** Lives in the same app (tab EDITOR); its Claude steps are in the sibling skill `editor-app` of this plugin. It needs a Remotion project: the app writes `src/EditorCompositions.tsx`, so `src/Root.tsx` must import it once (`import { EditorCompositions } from "./EditorCompositions";` and `<EditorCompositions />` inside the root fragment); offer to add that the first time. Styles come from `.claude/skills/*` plus `app/styles.json` (format, input, silence cutting per style).

**Google login** is off by default (the app only listens on localhost). It turns on only if the user sets `googleClientId` and `allowedEmails` in `skill-creator/config.local.json`.

The app (`skill-creator/server.mjs`, port 5190) runs the mechanical steps itself and stops where a step needs eyes or judgment. The user pastes a prompt here:

| Prompt | Input the app prepared | What you write | What the app does next |
|---|---|---|---|
| paso "escanear perfil" (only if the platform blocks it) | `project.json` | `POST /candidates` | previews |
| paso "elegir videos" | `reference/best_strip.jpg`, `reference/best.mp4`, `candidates.json`, `previews/<id>_strip.jpg` | `selection.json` | the user reviews and confirms in the app, then download |
| paso "screenshots" | `references.json`, `sheets.json`, `sheets/rNN_k.jpg` | `shots.json` | grabs full-res frames to `screenshots/` + `palette.json` |
| paso "describir categorías" | `screenshots/`, `shots.json`, `palette.json` | `categories.json` + `<STYLE> - categorias.md` | FigJam + structure unlock |
| paso "estructura de guion" | `transcripts/rNN.json/.txt`, `pacing.json`, `categories.json` | `structure.json` + `<STYLE> - estructura.md` | SCRIPT CREATOR can use the style |
| paso "crear skill" | everything above | the skill folder + `skill.json` | project complete |
| paso "figjam" | `GET /api/projects/<slug>/board` | the FigJam board + `figma.json` | |
| SCRIPT CREATOR, guion `<id>` | `skill-creator/scripts/<id>/request.json` + the style's project | `script.json` + `script.md` | shows the script |
| SCRIPT CREATOR, revisar guion `<id>` | `revision.json` + current `script.json` | new `script.json`/`script.md`, delete `revision.json` | shows the new version |

Project folder: `skill-creator/projects/<slug>/`. `project.json` has `creator`, `bestUrl`, `styleName`, `format`, `minVideos` (default 20), `referencesDir`, `seedCategories`. Make sure the app is running first (`preview_start` with name `skill-creator`) so the auto steps continue after you write a file. Write JSON atomically (write `x.tmp`, then rename) because the server polls the folder. Never edit files the app owns (`candidates.json`, `references.json`, `sheets.json`, `pacing.json`, `palette.json`, `*.done`).

**Claude automático** (toggle in the app sidebar, `.data/settings.json` `autoClaude`, off by default): the server itself runs `claude -p "<the step's prompt>"` from the video project root whenever a step in `select`, `shots`, `describe`, `structure`, `skill` (or a SCRIPT CREATOR guion/revision) is waiting for Claude. One job at a time, `--permission-mode acceptEdits` and an allow-list of Bash commands (python3, ffmpeg, curl, ls, mv…), 2 h timeout, log in `logs/<step>.claude.log`. If a run ends without writing the step's output, the app writes `<step>.auto_failed` and stops retrying until the user presses "Reintentar con Claude". It needs the `claude` CLI on this Mac (`curl -fsSL https://claude.ai/install.sh | bash`, then `claude` once to sign in; or `claudeBin` in `config.local.json`). In an automatic run nobody is watching: don't ask questions, don't start the app or a browser, decide with the skill's criteria. Workers and Claude jobs write `<step>.pid`, so a server restart never starts the same step twice.

**API calls from Bash need the local token** (the app may have Google login on): `-H "X-SC-Token: $(cat skill-creator/.data/token)"`. Never print the token in chat.

The quality bar (in this skill folder): `references/ejemplo-categorias-joseph-ig.md` (the 12-category breakdown behind IG VIRAL) for categories, and `references/ejemplo-estructura-y-guiones.md` (script structure from the Arthur Brooks references + finished scripts) for structure and scripts. The minimal-viral and ig-viral plugins show what a finished skill looks like. Write in Spanish, same voice and level of detail.

## Formats: vertical vs long horizontal (YouTube)

`project.json` has `format`: `short` (reels, TikToks, YouTube Shorts, 9:16) or `long` (YouTube videos, 16:9: lifestyle vlogs and similar). It is read from the best reference link (`watch?v=` / `youtu.be` → long) and the user can change it at creation. What changes for `long`:

- Scan lists the channel's `/videos` tab with yt-dlp (works without login; drops anything under 2 min). Shorts projects on YouTube list `/shorts`.
- Previews don't download the candidates: 12 frames are read straight from each 360p stream (3–95% of the runtime) into `previews/<id>_strip.jpg`. The titles in `candidates.json` help more than on IG (vlog series, collabs).
- References are **not downloaded** (`project.json` `storage: "stream"`, default for long; `"download"` keeps the old behavior). The "Preparar references" step only saves the links in `references.json` (`stream: true`, no `file`) and `fuentes.txt`. Frames and cut detection use a 360p copy that yt-dlp fetches into a `.tmp-*` folder and deletes right after each video (ffmpeg reading YouTube directly is throttled to ~1x realtime), whisper gets the audio track the same way, and "apply" seeks each screenshot straight from the 1080p stream. Stream URLs expire after a few hours, so the worker resolves a new one each time (`video_src` in `app/py/sc.py`). yt-dlp uses node as JS runtime (`--js-runtimes node:…`) to get those formats. Only `reference/best.mp4` stays on disk (for "Prueba la skill").
- Frames are taken every 2 s, near-identical frames are dropped (a static shot shows once, then every 24 s), and sheets are 5×6 tiles of 16:9. Labels read `rNN  m:ss  (seconds)`: put the number in parentheses in `shots.json` `t`.
- Seed categories add 07–14 (titles/intro, lower thirds and places, maps and routes, chapters, transitions, color and look, framing and camera, end screen and CTA). Drop seeds the style doesn't use instead of forcing shots into them; mark real new ones `"added": true`.
- In descriptions, measure on a 1920×1080 canvas, and also describe pacing (average shot length, how often graphics appear per minute, the structure of the intro and the chapters).

## Source "local": material propio (the user's own edited references)

`project.json` `source: "local"` means the style is not from a social creator: the references are videos the user edited themselves (e.g. XIAOMI: product reels for a brand). `localDir` is the folder (absolute path on this Mac, or `material` inside the project when the files were uploaded in the app), `bestFile` the best video if the user marked one (else empty), `creator.platform: "local"`. What changes:

- **scan** lists the folder (recursive, hidden files skipped): `candidates.json` items have `file` (absolute path to the original), `local: true`, `caption` = file name, `duration`, `width`/`height`, `codec`, `size`; plus `docs[]` (PDF, txt, md, docx…: scripts, content proposals, briefs). Nothing is downloaded and the originals are never modified.
- **previews**: 10 frames per video read straight from the original. `reference/best.mp4` exists only if the user marked `bestFile`.
- **elegir videos**: the user edited all of it, so the job is not "find the style" but **clean the set**: drop duplicates (`… copy`, `_1`, the same piece exported twice, a shorter cut of a longer one: compare the strips, keep the most complete/latest), drafts, and anything clearly outside the style (raw footage, a different client's look). Select everything else; `minVideos` is only a guide. If `bestFile` is empty, also pick the best video and add `"best": "<candidate id>"` to `selection.json`; the download step makes `reference/best.mp4` from it. Group near-duplicates in the rejected reasons ("duplicado de REDMI BUDS 8 PRO").
- **download** makes 1080p H.264 copies (`<Name> References/NN.mp4`, long side 1920) because sources are often 4K HEVC 10-bit; `references.json` has `source` (original path) per video. Screenshots and measurements are on these copies (1080×1920 canvas).
- **analyze** transcribes the copies. Product/brand reels may have little or no voice (music, VO only in parts, on-screen text carries the message): low word counts are normal, so lean on `changeTimes`/`cutTimes` and on-screen text for pacing.
- **estructura de guion**: read the `docs` too (with Read; PDFs page by page). Briefs and scripts written for these videos are the best source for the script structure: line them up with the finished edits (which script became which video, what the edit added or cut). If the videos are mostly music + text, the structure is the **on-screen text and shot sequence** (hook shot, feature beats, product hero, specs, price/CTA) rather than spoken beats; say so in `summary` and fill `onScreenText` in detail.
- **crear skill**: the style is the user's own, so the user's general editing rules may or may not apply: ask (in an automatic run, write the skill with them OFF and note it at the top of SKILL.md for the user to confirm). Reference index lists the original file paths from `fuentes.txt` instead of links.

## Paso "escanear perfil"

The app first tries to list the profile on its own (anonymous Instagram API / `yt-dlp --flat-playlist` for TikTok and YouTube). It never reads browser cookies unless the user starts it with `SC_BROWSER=<browser>`. When the platform blocks anonymous listing, the step becomes yours:

**No browser tool in this session?** Tell the user to paste the links in the box on the scan card in the app (one per line, ~40–60 videos of the profile); the app does the rest.

1. Open the creator's grid in your browser tool (the Claude desktop app's built-in browser, or Claude in Chrome): `https://www.instagram.com/<handle>/reels/` or `https://www.tiktok.com/@<handle>`. If a login wall shows, ask the user to sign in there (their own session), then continue.
2. Scroll until you have `scanLimit` (default 60) distinct videos, and collect them with `javascript_tool`: links matching `/reel/<code>/` (IG) or `/video/<id>` (TikTok), plus the view count shown on the tile.
3. Hand them to the app from Bash:
   `curl -s -X POST localhost:5190/api/projects/<slug>/candidates -H 'Content-Type: application/json' -H "X-SC-Token: $(cat skill-creator/.data/token)" -d @list.json`
   with `{"fullName": "<display name>", "items": [{"id": "<code>", "url": "https://www.instagram.com/reel/<code>/", "views": 123000}]}`.
   The app writes `candidates.json`, marks the scan done and starts the previews by itself.

## Paso "elegir videos"

Goal: at least `minVideos` videos from the creator that share the editing style of the best reference video, where the text, animations and graphics carry the edit in every one.

1. Look at `reference/best_strip.jpg` (16 frames). If needed, pull a few more frames from `reference/best.mp4` with ffmpeg. Write down the style fingerprint: caption treatment and fonts, background worlds, graphic types (cards, diagrams, illustrations, b-roll), how text animates, palette, framing.
2. Look at every `previews/<id>_strip.jpg`. To save turns, tile 4–6 strips into one labelled image in the scratchpad with PIL and read those. Use `candidates.json` captions/titles and durations as secondary hints only.
3. Score each one 0–10 against the fingerprint. Reject: plain talking head with little or no graphics, a different editing style (other fonts, other caption system, collabs edited by someone else), carousels/photos, very short clips with no edit.
4. Pick the best ≥ `minVideos`, most similar first. If fewer than `minVideos` really match, do not pad with weak ones: pick the real matches, then tell the user and suggest raising `scanLimit` (in `project.json`) and re-running "Escanear perfil".
5. Write `selection.json` (no `confirmed` field: the user confirms in the app, where they can also add or remove videos):
   ```json
   { "summary": "1–3 sentences: the style fingerprint you matched on",
     "selected": [ { "id": "<candidate id>", "score": 9, "reason": "short Spanish reason (fonts, cards, blue backgrounds…)" } ],
     "rejected": [ { "id": "…", "reason": "short Spanish reason" } ] }
   ```
   Order = numbering of the downloads (01, 02, …). Give every rejected candidate a reason too; the app shows it on the card.

## Paso "screenshots"

Goal: a screenshot of every important editing moment, categorized like the user did by hand for ARTHUR BROOKS and JOSEPH IG.

Seed categories (keep these ids and names):
01 On Screen Text (Captions) · 02 B-Roll + Text · 03 Illustrations + Text Animations · 04 Background + Text · 05 Text Animations · 06 Illustration Animations.

Add categories when the style has a recurring treatment the six do not cover, ids 07+ with `"added": true`. Typical ones: Captions + Overlay Cards, Split Screen, Numbers & Data, Transitions, Chapter markers / Section titles, CTA / End card, Talking head framing & backgrounds, Text behind subject, Phone / UI mockups.

1. Read every sheet in `sheets.json` (vertical: 6×4 frames 0.5 s apart; long: see above).
2. Pick moments: the frame where the element is fully on screen (for animations pick mid-motion and end state as two shots). One shot per distinct design; skip near-duplicates. Aim for 8–20 shots per category and every video represented; ~150–250 in total for 20 videos.
3. Write `shots.json`:
   ```json
   { "categories": [ { "id": "01", "name": "On Screen Text (Captions)" }, { "id": "07", "name": "Split Screen", "added": true } ],
     "shots": [ { "video": 3, "t": 12.5, "category": "01", "note": "karaoke caption, keyword in serif italic" } ] }
   ```
   `video` is the reference number (rNN), `t` the second on the sheet label (frames are exact: `fps=…:round=up`). The app writes `screenshots/CC_NN_rR_T.Ts.jpg` and `palette.json` (dominant colors per category).
4. Spot-check a few saved screenshots; if one missed the moment, fix its `t`, then `POST /api/projects/<slug>/run/apply`.

The user can move screenshots between categories, create categories or remove shots in the app (`deleted: true` in `shots.json`, `shots.dirty` until they press "Aplicar cambios"). Respect their edits in later steps.

## Paso "describir categorías"

For every category, look at its full-resolution screenshots and answer the user's four questions:

1. **¿De qué está hecha?** the elements, variants and what they do in the story (quote on-screen text as examples).
2. **Fuentes:** families and weights. Identify the actual fonts when the creator shows them or they are recognisable; otherwise give the closest match and a free substitute (Google Fonts / OFL). Relative sizes between primary and accent text.
3. **Colores:** measured hex codes. Start from `palette.json` (dominant colors per category), then sample specific elements with PIL (median over the area, not one pixel) and name each role (text, accent, background, card, highlight). Put the hexes in `palette`.
4. **Tamaños y patrones:** sizes in px on a 1080×1920 canvas (1920×1080 for long-form; scale if the source is smaller), vertical position as % of height, widths as % of width, timings if visible, and the rules that repeat (when it appears, what it never does).

Also write an `overview`: the base system that repeats across all categories (type pairing, background worlds, palette, signature habits), like the top of JOSEPH IG - categorias.md.

Write `categories.json`:
```json
{ "overview": "…",
  "categories": [ { "id": "01", "name": "…", "added": false,
    "makeup": "…", "fonts": "…", "colors": "…", "sizes": "…", "palette": ["#FFFFFF", "#2F6BFF"] } ] }
```
Markdown `**bold**` and `*italic*` are rendered by the app. Also write the same content to `skill-creator/projects/<slug>/<styleName> - categorias.md`, using the JOSEPH IG file's format.

## Paso "estructura de guion"

Goal: the script skeleton the style's videos share, precise enough that SCRIPT CREATOR can write new scripts that fit the edit.

1. Read every `transcripts/rNN.txt` (and the word timings in `rNN.json` when you need to time a beat), plus `pacing.json` (durations, words, words per minute, cuts per minute, average shot, first word, 3-second hook per video).
2. Segment each transcript into beats and line them up across videos: hook (how the first sentence works: paradox, number, "you're doing X wrong", a story cold open…), setup / loop, body (list of 3, A vs B, story, step by step), proof (number, personal example, client), reframe, closing line, CTA. Use whatever beats the style really has; for long-form, also chapters, intro length, recurring segments, outro.
3. Connect the script to the edit: which beats carry which categories (e.g. numbers land on 04 Background + Text, nouns become 02 overlay cards), how many words fit on screen, where the hero word goes. Use `categories.json` and the screenshots' notes.
4. Write `structure.json`:
   ```json
   { "summary": "2–4 sentences: how a video in this style is built",
     "durationRange": "35–50 s", "wordsRange": "110–150",
     "beats": [ { "name": "Gancho", "share": 0.1, "timing": "0–4 s", "purpose": "…", "patterns": ["…"], "examples": ["exact quotes from the transcripts"], "editing": "which categories carry this beat" } ],
     "hookPatterns": [ { "name": "Creencia común → está mal", "template": "Todo el mundo cree que ___. Es al revés.", "examples": ["…"] } ],
     "rules": ["sentence length, person (tú/usted), vocabulary, rhythm, repetition, how numbers are said…"],
     "ctaPatterns": ["…"],
     "onScreenText": "how the spoken script becomes on-screen text in this style" }
   ```
   `share` values add up to ~1. Quote real lines as examples (short ones). Also write `<styleName> - estructura.md` with the same content for humans.

## Paso "crear skill"

Build the editing skill with the same structure as the minimal-viral and ig-viral plugins (installed from `agencia-skills`; read their SKILL.md to match the format): `.claude/skills/<style-slug>/SKILL.md` with the style rules (from categories, structure and pacing), `references/` (categorias.md as figma-board.md, estructura.md, reel-by-reel notes, animation timings measured from the reference videos, reference index with the links from `<Name> References/fuentes.txt`), and a Remotion kit under `src/reels/<style-slug>-kit/` with a demo comp registered in `src/Root.tsx`. Ask the user whether their general editing rules (if they have any in memory or CLAUDE.md) apply to this style. Then write `skill.json`: `{"name": "<style>", "path": ".claude/skills/<style-slug>", "kit": "src/reels/<style-slug>-kit", "demo": "<CompId>"}`.

"Prueba la skill …" (button in the app): render the demo comp (or a short clip the user gives) with the new skill, put it side by side with `reference/best.mp4`, and list what differs. "Publica la skill … en el marketplace": propose it to `prodbydeka/agencia-skills` as a new plugin through a pull request, as in §9 (folder `plugins/<style-slug>/` with `.claude-plugin/plugin.json` and `skills/<style-slug>/`, plus an entry in `.claude-plugin/marketplace.json`). Don't ship the creator's videos or screenshots, only the notes.

## Paso "figjam"

Build the jam named after the style (`styleName`): one section per category, screenshots on the left (5 columns 9:16, or 3 columns 16:9 for long-form), heading plus the four answers on the right, title and overview on top. Two routes:

- **The user runs the plugin** (`skill-creator/figma-plugin/`, imported once via Plugins → Development → Import plugin from manifest; it asks for the token once). Point them to the FigJam tab in the app.
- **You build it** in your browser tool with the user's Figma session: open figma.com, create a new FigJam board, rename it to `styleName`, then drive `window.figma` from the page console (reload the page if it says "plugin closed"). Fetch `http://localhost:5190/api/projects/<slug>/board` and each image with the `X-SC-Token` header, and reproduce the layout of `skill-creator/figma-plugin/code.js` (same constants; the console has no plugin id, so tag every top-level node with `setSharedPluginData("skillcreator", "board", slug)` instead of `setPluginData`, and build a few sections per `javascript_tool` call so no call runs too long). Finally `POST /api/projects/<slug>/figma` with `{"url": "https://www.figma.com/board/<key>/…"}`.

## SCRIPT CREATOR: "Corre SCRIPT CREATOR, guion `<id>`"

`skill-creator/scripts/<id>/request.json` holds the user's answers: `style` (a project slug, or `skill:<slug>` for an installed skill), `structurePath` (the structure to follow), `skillPath`, `styleName`, `format`, `brand`, `speaker`, `language`, `topic` (de qué es), `about` (de qué trata), `keyPoints`, `source`, `audience`, `goal`, `tone[]`, `duration`, `variants`, `scenes` (long-form), `assets[]` (what they can film), `ctaType`, `ctaDetail`, `avoid`.

1. Load the style: the structure at `structurePath` (required). Project styles: also `categories.json`, `pacing.json` and 3–5 transcripts closest to the topic or goal from the project. Skill styles (`skill:<slug>`): `<skillPath>/SKILL.md`, `references/pacing.json`, `references/estructura.md` and 3–5 of `references/transcripts/rNN.txt`. If `brand` is set, read `brand/<brand>/brand.json` (`voice`: vos / tú / usted, `offer`, `tagline`, `cta`, `audience`, `about`, `avoid`, `language`) and any guiones already in `brand/<brand>/guiones/`.
2. If an answer is missing and you can't make a sensible choice, ask the user in chat before writing (one short question list). Otherwise go.
3. Write `variants` versions with different angles. Each one follows the style's beats and `rules`, lands inside its word range for the chosen `duration` (use the style's words per minute: words ≈ wpm × minutes), and only asks for footage the user has (`assets`). Give each version 3 hooks of different types from `hookPatterns`.
4. For every beat: what is said (`voice`, ready to read aloud), the on-screen text in the style's caption rules with the hero word, the editing treatment named by category (`"category": "04 Background + Text"`) plus a short note, and what to film (`broll`). Number of words on screen and where graphics go must match how the reference videos do it.
5. Write `script.json`:
   ```json
   { "title": "…", "whyItFits": "how this follows the style's structure and edit",
     "variants": [ { "name": "…", "angle": "…", "estSeconds": 42, "wordCount": 128,
       "hooks": [ { "type": "Creencia común → está mal", "text": "…", "onScreen": "…" } ], "chosenHook": 0,
       "beats": [ { "part": "Gancho", "start": 0, "end": 4, "voice": "…", "onScreen": "…", "visual": "…", "category": "04 Background + Text", "broll": "…" } ],
       "cta": { "voice": "…", "onScreen": "…" }, "shootList": ["…"], "caption": "post copy" } ] }
   ```
   And `script.md` (readable version: title, why it fits, each version with hooks, a beat table and the CTA). If `brand` is set, also save the .md to `brand/<brand>/guiones/NN-<slug>.md` (next number in that folder).
6. "revisar guion `<id>`": read `revision.json` (the user's notes), move the current `script.json` into `history.json` (append), write the new version, then delete `revision.json`. Keep the user's chosen hook unless the notes change it.

## 9. Improving this skill (shared with the whole agency)
This skill and the app are shared through the private GitHub repo `prodbydeka/agencia-skills` (plugin `skill-creator`). Every user gets updates from there.

**When to offer it:** when the user corrected how a step should be done in a way that should apply to everyone (a better way to pick videos, a missing category, a script rule), or found a bug in the app. Not for one-off project choices. Ask once: "¿Quieres que lo proponga como mejora de SKILL CREATOR para toda la agencia?" Only continue on a clear yes.

**How to propose (never edit `main` directly):**
1. Check `gh auth status` (the user must be logged in and have access to the repo; if `gh` is missing, tell the user to run `brew install gh` and `gh auth login --web`).
2. Clone into a temporary folder: `gh repo clone prodbydeka/agencia-skills <tmp>/agencia-skills`. Never edit the installed plugin copy under `~/.claude/plugins/`, it gets overwritten on update.
3. Create a branch `propuesta/<short-kebab-topic>`.
4. Edit only files under `plugins/skill-creator/skills/skill-creator-app/` (app code changes go in `app/`). Make the smallest change that captures the lesson. Do not bump the version in `plugin.json` or `app/VERSION` (the owner does that when merging).
5. Commit, push the branch, and open a pull request with `gh pr create --base main`. The PR description, in Spanish, says what changed, why, and who proposed it.
6. Give the user the PR link and tell them the owner (prodbydeka) reviews and approves it; the change reaches everyone after it is merged.

**If the user is the owner (`gh api user --jq .login` is `prodbydeka`):** still use a pull request unless they say to push straight to `main`; when merging, bump `version` in `plugins/skill-creator/.claude-plugin/plugin.json` and `app/VERSION` together.
