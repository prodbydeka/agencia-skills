#!/bin/zsh
# Copies the team's brands (what the editor and SCRIPT CREATOR need) into a plugin copy of the app:
#   zsh skill-creator/mac/bundle-brands.sh <plugin>/skills/skill-creator-app/app
# Leaves out heavy or raw material: VIDEOS/, client voice notes (contexto/audios), reference scouting
# (referencias/), and Finder files. The app copies app/brands into brand/ on its next start.
set -e
HERE="${0:A:h}"; ROOT="${HERE:h:h}"; DEST="${1:?ruta a la carpeta app/ del plugin}"
rm -rf "$DEST/brands"; mkdir -p "$DEST/brands"
rsync -a --exclude ".DS_Store" --exclude ".bundled.json" --exclude "VIDEOS/" --exclude "contexto/audios/" --exclude "referencias/" \
  --exclude "*.mp4" --exclude "*.mov" --exclude "*.m4a" --exclude "*.wav" \
  --include "*/" --include "*.json" --include "*.md" --include "*.txt" --include "*.svg" --include "*.png" --include "*.jpg" --include "*.html" --exclude "*" \
  "$ROOT/brand/" "$DEST/brands/"
find "$DEST/brands" -maxdepth 1 -type f ! -name "editing-rules.json" -delete
find "$DEST/brands" -type d -empty -delete
du -sh "$DEST/brands"; find "$DEST/brands" -type f | sed "s|$DEST/brands/||" | sort
