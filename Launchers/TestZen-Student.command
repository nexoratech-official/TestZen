#!/bin/sh
# TestZen Student launcher (macOS: double-click | Linux: sh TestZen-Student.command)
CFG="$HOME/.testzen"; mkdir -p "$CFG"
echo
echo "  =================================================="
echo "    TestZen - AI-Powered Online Examination & Proctoring"
echo "  =================================================="
echo
printf "  Paste your exam LINK or CODE (or just press Enter): "; read IN
[ -z "$IN" ] && [ ! -f "$CFG/server.txt" ] && exit 0
ORIGIN=""; ID=""
case "$IN" in
  http*) ORIGIN=$(printf '%s' "$IN" | sed -E 's#^(https?://[^/]+).*#\1#'); ID=$(printf '%s' "$IN" | sed -nE 's#^https?://[^/]+/e/([A-Za-z0-9]+).*#\1#p');;
  *) ID="$IN"; [ -f "$CFG/server.txt" ] && ORIGIN=$(cat "$CFG/server.txt");;
esac
if [ -z "$ORIGIN" ]; then
  echo; echo "  First time only: ask your faculty for the TestZen server address (example: https://192.168.1.10:3443)"
  printf "  Server address: "; read ORIGIN
fi
[ -z "$ORIGIN" ] && exit 0
case "$ORIGIN" in http*) ;; *) ORIGIN="http://$ORIGIN";; esac
printf '%s\n' "$ORIGIN" > "$CFG/server.txt"
URL="$ORIGIN/?x=$ID"
BR=""
for C in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" "/Applications/Chromium.app/Contents/MacOS/Chromium"; do [ -x "$C" ] && BR="$C" && break; done
if [ -z "$BR" ]; then for C in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge; do P=$(command -v "$C" 2>/dev/null) && [ -n "$P" ] && BR="$P" && break; done; fi
if [ -z "$BR" ]; then echo "  Chrome/Edge not found - opening default browser."; (open "$URL" 2>/dev/null || xdg-open "$URL"); exit 0; fi
"$BR" --app="$URL" --start-fullscreen --user-data-dir="$CFG/profile" --no-first-run --no-default-browser-check --ignore-certificate-errors --unsafely-treat-insecure-origin-as-secure="$ORIGIN" >/dev/null 2>&1 &
