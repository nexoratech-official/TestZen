@echo off
rem Makes this PC reachable from the internet (PUBLIC mode). Needs Cloudflare's free "cloudflared" installed once: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
rem 1) Start TestZen first (START-TestZen-Admin.bat). 2) Run this file. 3) Copy the https://....trycloudflare.com address it prints
rem 4) Paste it in TestZen admin > "Public link", choose Public, Save. (The address changes each time you run this.)
cloudflared tunnel --url http://localhost:3000
pause
