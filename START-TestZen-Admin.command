#!/bin/sh
# TestZen Admin launcher (macOS: double-click | Linux: sh START-TestZen-Admin.command)
cd "$(dirname "$0")" || exit 1
echo; echo "  TestZen - AI-Powered Online Examination & Proctoring"; echo
command -v node >/dev/null 2>&1 || { echo "  Node.js is not installed. Install it from https://nodejs.org and run this again."; exit 1; }
[ -d node_modules/selfsigned ] || { echo "  First run: installing packages (needs internet, one time)..."; npm install || { echo "  npm install failed."; exit 1; }; }
node server.js &
SP=$!
sleep 4
(open "http://localhost:3000/launcher" 2>/dev/null || xdg-open "http://localhost:3000/launcher" 2>/dev/null)
echo "  Admin dashboard opened. KEEP THIS WINDOW OPEN during exams. Press Ctrl+C to stop the server."
wait $SP
