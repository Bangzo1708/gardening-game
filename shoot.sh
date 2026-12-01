#!/bin/bash
# Take the four entry screenshots (1280x720) with headless Camoufox.
# Firefox's --screenshot sometimes fires before the first frame is drawn,
# so retry until the file is a real render (>50 KiB), up to 3 tries.
set -u
BIN="$HOME/.cache/camoufox/browsers/official/158.0.1-beta.41-3f2eb1d0/camoufox-bin"
OUT="$HOME/workspace/makefun/gardening-game/screenshots"
TMP="$HOME/workspace/tmp/final-shots"
mkdir -p "$OUT" "$TMP/prof"
shot() {
  local name="$1"
  local query="$2"
  local dest="$OUT/$name"
  local tmp="$TMP/$name.png"
  rm -f "$dest" "$tmp"
  for try in 1 2 3; do
    HOME="$TMP" TMPDIR="$TMP" timeout 90 "$BIN" --headless --no-remote \
      --profile "$TMP/prof" \
      --screenshot "$tmp" --window-size=1280,720 \
      "http://127.0.0.1:8933/$query" >/dev/null 2>&1
    if [ -f "$tmp" ]; then
      size=$(stat -c%s "$tmp")
      if [ "$size" -gt 50000 ]; then
        python3 - "$tmp" "$dest" <<'EOF'
import sys
from PIL import Image
Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], 'JPEG', quality=88)
EOF
        echo "$name: $(stat -c%s "$dest") bytes (try $try)"
        return 0
      fi
    fi
    sleep 1
  done
  echo "$name: FAILED after 3 tries"
}
shot "1-cover.jpg" "?shot=cover&seed=7"
shot "2-harvest.jpg" "?shot=harvest&seed=7"
shot "3-rain.jpg" "?shot=rain&seed=7"
shot "4-winter.jpg" "?shot=winter&seed=7"
ls -la "$OUT"
