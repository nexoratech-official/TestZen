@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title TestZen - Admin
echo.
echo   ==================================================
echo     TestZen - AI-Powered Online Examination
echo     ^& Proctoring
echo     Admin: starts the server and opens the dashboard
echo   ==================================================
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo   Node.js is not installed. Opening the download page - install it, then run this file again.
  start "" "https://nodejs.org"
  pause
  exit /b 1
)
if not exist "node_modules\selfsigned" (
  echo   First run: installing required packages ^(needs internet, one time^)...
  call npm install
  if errorlevel 1 (
    echo   npm install failed. Check the internet connection and run this file again.
    pause
    exit /b 1
  )
)
echo   Starting the TestZen server in a new window. KEEP THAT WINDOW OPEN during exams.
start "TestZen Server - keep this window open" cmd /k "node server.js"
timeout /t 4 /nobreak >nul
start "" "http://localhost:3000/launcher"
echo.
echo   Launcher dashboard opened in your browser ^(Admin, Faculty and Student buttons^). Admin password: admin123 ^(or your ADMIN_PASS^).
echo   The server window shows the link to share with students and the faculty link.
echo   If students cannot connect, run allow-firewall.bat once as Administrator.
echo.
pause
