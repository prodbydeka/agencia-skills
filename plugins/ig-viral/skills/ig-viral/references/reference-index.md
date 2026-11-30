# Reference index

## Files
These paths exist only in the owner's project (videos and screenshots are not shipped). Anyone can watch the reels on Instagram:

| Reel | Instagram |
|---|---|
| R1 | https://www.instagram.com/reel/DfRC0iSBhSH/ |
| R2 | https://www.instagram.com/reel/DfOc6-vBTEX/ |
| R3 | https://www.instagram.com/reel/DfJkkt9MtMZ/ |
| R4 | https://www.instagram.com/reel/DfERY0mRIVK/ |
| R5 | https://www.instagram.com/reel/DfBkdQHvAUj/ |
| R6 | https://www.instagram.com/reel/De_jMXQh2a5/ |
| R7 | https://www.instagram.com/reel/DeyRagsNK_a/ |
| R8 | https://www.instagram.com/reel/Devdl12NSrR/ |
| R9 | https://www.instagram.com/reel/Des4fRaP8-B/ |
| R10 | https://www.instagram.com/reel/DeqUr6MJ2Kw/ |
| R11 | https://www.instagram.com/reel/Deo7N1ehUXX/ |
| R12 | https://www.instagram.com/reel/DejD-vGhJmX/ |
| R13 | https://www.instagram.com/reel/Dd-osELoAUC/ |

- Reels: `IG REFERENCES/1.mp4`–`13.mp4` (H.264, 1080×1920). `IG REFERENCES/fuentes.txt` maps each number to its Instagram URL.
- Screenshots: `IG REFERENCES/screenshots/CC_NN_rR_Ts.jpg` (CC = category 01–12, NN = order, R = reel, T = second). 720 px wide.
- Category notes: `IG REFERENCES/JOSEPH IG - categorias.md` (= `references/figma-board.md`).
- FigJam: board "JOSEPH IG" (one section per category, the same screenshots and notes).

## Categories → screenshot prefix
| Prefix | Category | Best examples (reel @ s) |
|---|---|---|
| 01 | On Screen Text (Captions) | R1@38 *forever* + red circle, R9@25.5 big *Second,*, R13@3 blue italic |
| 02 | Captions + Overlay Cards | R4@7 icon row, R1@41 price card, R8@3 avatar, R11@29 Stripe, R12@15 B&W inset |
| 03 | Split Screen | R1@6 locked course card, R2@17 "458", R4@52.5 raw → pretty, R11@50 "Service *your clients*" |
| 04 | Background + Text | R4@9–10 word-by-word "*dead?*", R3@51 "2 weeks … *forever*", R12@13 "GOOD enough." |
| 05 | B-Roll UI + Text | R2@11.5 Claude prompt, R2@42.5 "6 hours" wall, R5@8.5 IG profile, R8@45.5 green highlight |
| 06 | Illustrations + Text | R10@25 60-30-10, R10@35 thirds grid, R6@38.5 node tree, R12@47.5 orbit, R13@40.5 logo cloud |
| 07 | Text Animations | R4@8–10, R1@2.5–3.5, R3@50–51, R9@4–5.5, R12@16.5 text behind the head |
| 08 | Illustration Animations | R10@9–17 swatches, R12@49–51.5 curve, R6@36.5–38.5 nodes, R12@45.5–48 orbit |
| 09 | Numbers & Data | R1@0–2 count-up, R6@3.5 countdown, R12@9–10.5 ring, R12@1.5 balance card |
| 10 | Chapter Markers / Steps | R6@11.5 diamond, R10@26.5 diamond + ghost word, R13@22 stepper, R8@22.5 timeline |
| 11 | Transitions & Frame Tricks | R1@4 panel slide, R1@25.5 blur, R6@13.5–17 zoom-out into phone, R11@16.5 person on a collage |
| 12 | CTA (Comment) | R2@57 typing bar, R9@61.5 cursor on "Get Lifetime Access", R11@62 comments panel |

## Making a reference excerpt for a planning page
```bash
ffmpeg -ss <start> -t 3 -i "IG REFERENCES/<N>.mp4" -vf scale=-2:360 -an -c:v libx264 -crf 28 -pix_fmt yuv420p -movflags +faststart out/<slug>/refs/<name>.mp4
```
