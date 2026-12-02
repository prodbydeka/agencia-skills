#!/bin/zsh
# Builds "SKILL CREATOR.app" (MarLeads icon) and installs it in /Applications.
# The app starts the local server if it is not running yet and opens the UI in its own window.
# Usage: zsh skill-creator/mac/build-app.sh [destination folder]
set -e
HERE="${0:A:h}"
ROOT="${HERE:h:h}"
DEST="${1:-/Applications}"
APP="$DEST/SKILL CREATOR.app"
TMP="$(mktemp -d)"

NODE_DIR="$(dirname "$(command -v node)")"

# --- icon: logo in a macOS rounded square with the standard margin ---
python3 - "$ROOT/skill-creator/ui/brand/logo.jpg" "$TMP/icon_1024.png" <<'PY'
import sys
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
S, box, r = 1024, 824, 185
logo = Image.open(src).convert("RGBA").resize((box, box), Image.LANCZOS)
mask = Image.new("L", (box, box), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, box - 1, box - 1), r, fill=255)
canvas = Image.new("RGBA", (S, S), (0, 0, 0, 0))
canvas.paste(logo, ((S - box) // 2, (S - box) // 2), mask)
canvas.save(out)
PY
ICONSET="$TMP/AppIcon.iconset"; mkdir -p "$ICONSET"
for s in 16 32 128 256 512; do
  sips -z $s $s "$TMP/icon_1024.png" --out "$ICONSET/icon_${s}x${s}.png" >/dev/null
  sips -z $((s*2)) $((s*2)) "$TMP/icon_1024.png" --out "$ICONSET/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$ICONSET" -o "$TMP/AppIcon.icns"

# --- bundle ---
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$TMP/AppIcon.icns" "$APP/Contents/Resources/AppIcon.icns"
VERSION="$(cat "$ROOT/skill-creator/VERSION" 2>/dev/null || echo 1.0.0)"

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>SKILL CREATOR</string>
  <key>CFBundleDisplayName</key><string>SKILL CREATOR</string>
  <key>CFBundleIdentifier</key><string>com.marleads.skillcreator</string>
  <key>CFBundleExecutable</key><string>SKILL CREATOR</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>$VERSION</string>
  <key>LSMinimumSystemVersion</key><string>11.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>LSArchitecturePriority</key><array><string>arm64</string><string>x86_64</string></array>
</dict></plist>
PLIST

cat > "$APP/Contents/MacOS/SKILL CREATOR" <<SH
#!/bin/zsh
# Apple Silicon: never run under Rosetta (python would then load as Intel and miss its arm64 packages)
if [ "\$(/usr/sbin/sysctl -n hw.optional.arm64 2>/dev/null)" = "1" ] && [ "\$(/usr/bin/arch)" != "arm64" ]; then exec /usr/bin/arch -arm64 /bin/zsh "\$0" "\$@"; fi
ROOT="$ROOT"
URL="http://localhost:5190"
LOG="\$HOME/Library/Logs/SKILL CREATOR.log"
export PATH="$NODE_DIR:/opt/homebrew/bin:/usr/local/bin:\$HOME/.local/bin:/usr/bin:/bin:/usr/sbin:/sbin:\$PATH"

if [ ! -f "\$ROOT/skill-creator/server.mjs" ]; then
  osascript -e 'display alert "SKILL CREATOR" message "No encuentro la app. Si el proyecto está en un disco externo, conéctelo y vuelva a abrirla."'
  exit 1
fi

up() { curl -s -o /dev/null --max-time 1 "\$URL/login.html"; }
if ! up; then
  cd "\$ROOT"
  nohup node skill-creator/server.mjs >>"\$LOG" 2>&1 &
  for i in {1..60}; do up && break; sleep 0.25; done
  if ! up; then
    osascript -e 'display alert "SKILL CREATOR" message "El servidor no arrancó. Revise ~/Library/Logs/SKILL CREATOR.log"'
    exit 1
  fi
fi

# already open? bring that window to the front instead of opening another one
FOUND="\$(osascript 2>/dev/null <<'AS'
if application "Google Chrome" is running then
  tell application "Google Chrome"
    repeat with w in windows
      set i to 0
      repeat with t in tabs of w
        set i to i + 1
        if URL of t starts with "http://localhost:5190" then
          set active tab index of w to i
          if minimized of w then set minimized of w to false
          set index of w to 1
          activate
          return "yes"
        end if
      end repeat
    end repeat
  end tell
end if
return "no"
AS
)"
[ "\$FOUND" = "yes" ] && exit 0

if [ -d "/Applications/Google Chrome.app" ]; then
  open -na "Google Chrome" --args --app="\$URL" --new-window
else
  open "\$URL"
fi
SH
chmod +x "$APP/Contents/MacOS/SKILL CREATOR"
rm -rf "$TMP"
touch "$APP"
echo "Instalada: $APP"
