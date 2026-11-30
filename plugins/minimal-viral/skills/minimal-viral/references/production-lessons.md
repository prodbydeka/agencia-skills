# Production lessons from shipped reels

Learned while editing real takes (Spanish talking heads, Olger Díaz / Ramit Sethi series, MAR LEADS, Natación) and from the user's revision notes. These apply to every reel in this style unless the user says otherwise.

## Layout and safe zones
- All captions and titles stay inside the platform safe zone: text between y ≈ 250 and 1480 of 1920. Nothing in the top ~250 px or the bottom ~440 px.
- Talking-head caption lane: on the chest, around y 1180–1240 for a medium shot. Hook title: top-left (x ~60, y ~260–300) over a soft top dark gradient so it reads on any room.
- On photo or b-roll cards, put the lockup in the image's empty area (sky, wall, table) and pick the y per card; do not force one y for every card.
- **Descenders and stacked lines:** a hero with a descender (p, g, q, y, j) must not touch the line below. When a lockup has a long trailing phrase, give it its own row ~140–160 px lower instead of tucking it under the hero.
- Re-check every label against every other element at the frame where both are visible; numbers, small caps labels and ghost words collide easily.

## Background and the speaker
- Default is the **normal room background**. Person cutouts (segmentation mattes) for "text behind the head" flicker and bleed through furniture on real home footage; the user rejected them. Only do it when the user asks and the footage has clean separation.
- Smooth framing: keyframed pushes (100% → ~112–125%) eased over 12–16 frames. Never jump zooms.

## Timing
- Captions: on the word onset minus ~2 frames.
- **Image / b-roll / photo cards enter only after the previous phrase has finished** (at the end of the last word before them), never in the middle of a word. Captions inside the card still follow onsets.
- Hold cards that carry a number or a stat at least ~1.5 s so they can be read.
- A card's end snaps to a phrase end and at least one frame after any source camera change, so no stray frame of the other angle leaks.

## Cards and transitions
- Cards live in their own layer that fades in/out over 5–8 frames and sits **above** the captions, so the next caption is already there as the card fades.
- The footage underneath blurs while a card covers it and sharpens as the card leaves. Never put a blur filter on the full-frame card itself (its edges go transparent and show the video).
- No decorative arc-whip lines between scenes unless asked; they read as glitches.
- Photo cards (the user's own photos or stills): slow push 1.0 → 1.06, vignette and a paper/grain texture so they match the style. A fast list of examples ("comida, restaurantes, asado, tours") becomes a montage, one photo per spoken item, in spoken order.

## Content conventions
- When the speaker cites a person (an author, an expert), show a **name card with a real photo** of that person. Use a different photo in every reel of a series.
- Numbered points that the speaker phrases as questions are shown as questions, with Spanish opening and closing marks (¿…?).
- Keep the brand or product names the speaker says in the hook title when they carry the idea (e.g. "Netflix").
- Ask about the CTA; the default for these reels has been no CTA.
- Music fits the script's mood (calm lofi / jazzy for reflective money talks), ducked under the voice.

## Diagrams and SVG
- Count matches the concept (3 decisions → 3 nodes, 5 expenses → 5 bars).
- A full circle drawn as one SVG arc with near-identical endpoints has an ambiguous centre and jumps; draw it as **two half arcs**.
- Jigsaw pieces: build them with a parametric edge function (tab/blank per side) so the last piece can lock in exactly on the spoken word.
- Engravings or line art (a brain, an organ): convert to light lines on transparent so they sit on dark cards.

## Assets
- Check the project's own asset folders first (stock b-roll, SFX, paper textures, film burns, music) before sourcing online.
- Painterly b-roll and portraits can be found on Pinterest in the browser; pick the original-size image. Tell the user these images are not free-licensed. Prefer free sources (Wikimedia Commons CC0) when one fits.
- When something cannot be found, build the rest and ask the user for it.

## Audio and export
- Normalize the mixed audio to -14 LUFS, true peak -1.5 dB: `loudnorm=I=-14:TP=-1.5:LRA=11` and add `-ar 48000` (loudnorm otherwise outputs 96 kHz). Measure the result and report it.
- SFX are subtle: a soft whoosh on card entries, click on chart ticks, shutter on photo cards.
- Export the final flat into the exports folder with a descriptive title (the hook phrase), keep previous versions as `… v2`, `… v3`.

## Scripts written for this style
When asked to write the script too, use the skeleton derived from the reference reels: hook with the thesis in the first sentence (a paradox, or "common belief → wrong", said twice) → a short question loop → a numbered list of 3, or A vs B, with one concrete number and one personal example → a reframe line → a circular, quotable close built on an antithesis. Spanish 30–45 s ≈ 100–130 words. Mark hero words and visual beats in the script so the plan maps onto it.
