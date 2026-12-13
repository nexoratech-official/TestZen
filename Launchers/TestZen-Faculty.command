#!/bin/sh
# TestZen Faculty launcher (macOS: double-click | Linux: sh TestZen-Faculty.command)
CFG="$HOME/.testzen"; mkdir -p "$CFG"
echo
echo "  TestZen - AI-Powered Online Examination & Proctoring"
echo "  Faculty dashboard"; echo
ORIGIN=""; [ -f "$CFG/server.txt" ] && ORIGIN=$(cat "$CFG/server.txt")
if [ -n "$ORIGIN" ]; then
  echo "  Saved server: $ORIGIN"; printf "  Press Enter to use it, or paste a new server address: "; read NEW; [ -n "$NEW" ] && ORIGIN="$NEW"
else
  echo "  Ask the admin for the TestZen server address (example: http://192.168.1.10:3000)"; printf "  Server address: "; read ORIGIN
fi
[ -z "$ORIGIN" ] && exit 0
case "$ORIGIN" in http*) ;; *) ORIGIN="http://$ORIGIN";; esac
ORIGIN=$(printf '%s' "$ORIGIN" | sed -E 's#^(https?://[^/]+).*#\1#')
printf '%s\n' "$ORIGIN" > "$CFG/server.txt"
URL="$ORIGIN/faculty"
BR=""
for C in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" "/Applications/Chromium.app/Contents/MacOS/Chromium"; do [ -x "$C" ] && BR="$C" && break; done
if [ -z "$BR" ]; then for C in google-chrome google-chrome-stable chromium chromium-browser microsoft-edge; do P=$(command -v "$C" 2>/dev/null) && [ -n "$P" ] && BR="$P" && break; done; fi
if [ -z "$BR" ]; then (open "$URL" 2>/dev/null || xdg-open "$URL"); exit 0; fi
"$BR" --app="$URL" --start-maximized --user-data-dir="$CFG/profile-faculty" --no-first-run --no-default-browser-check --ignore-certificate-errors >/dev/null 2>&1 &
