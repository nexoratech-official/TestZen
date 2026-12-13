@echo off
setlocal EnableExtensions EnableDelayedExpansion
title TestZen - Faculty
set "CFG=%APPDATA%\TestZen"
if not exist "%CFG%" mkdir "%CFG%"
echo.
echo   ==================================================
echo     TestZen - AI-Powered Online Examination
echo     ^& Proctoring
echo     Faculty dashboard
echo   ==================================================
echo.
set "ORIGIN="
if exist "%CFG%\server.txt" set /p ORIGIN=<"%CFG%\server.txt"
if defined ORIGIN (
  echo   Saved server: !ORIGIN!
  set "NEW="
  set /p "NEW=  Press Enter to use it, or paste a new server address: "
  if defined NEW set "ORIGIN=!NEW!"
) else (
  echo   Ask the admin for the TestZen server address ^(example: http://192.168.1.10:3000^)
  set /p "ORIGIN=  Server address: "
)
if not defined ORIGIN goto :eof
set "T2=!ORIGIN:~0,4!"
if /i not "!T2!"=="http" set "ORIGIN=http://!ORIGIN!"
for /f "tokens=1,2 delims=/" %%a in ("!ORIGIN!") do set "ORIGIN=%%a//%%b"
>"%CFG%\server.txt" echo(!ORIGIN!
set "URL=!ORIGIN!/faculty"
set "BR="
for %%P in ("%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe") do (
  if not defined BR if exist %%P set "BR=%%~P"
)
if not defined BR (
  start "" "!URL!"
  goto :eof
)
start "" "!BR!" --app="!URL!" --start-maximized --user-data-dir="%CFG%\profile-faculty" --no-first-run --no-default-browser-check --ignore-certificate-errors
exit /b
