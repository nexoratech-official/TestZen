@echo off
setlocal EnableExtensions EnableDelayedExpansion
title TestZen - Student
set "CFG=%APPDATA%\TestZen"
if not exist "%CFG%" mkdir "%CFG%"
echo.
echo   ==================================================
echo     TestZen - AI-Powered Online Examination
echo     ^& Proctoring
echo   ==================================================
echo.
set "IN="
set /p "IN=  Paste your exam LINK or CODE ^(or just press Enter^): "
if not defined IN if not exist "%CFG%\server.txt" goto :eof
set "ORIGIN="
set "ID="
set "T=!IN:~0,4!"
if /i "!T!"=="http" (
  for /f "tokens=1,2,3,4 delims=/" %%a in ("!IN!") do (
    set "ORIGIN=%%a//%%b"
    if /i "%%c"=="e" set "ID=%%d"
  )
) else (
  set "ID=!IN!"
  if exist "%CFG%\server.txt" set /p ORIGIN=<"%CFG%\server.txt"
)
if not defined ORIGIN (
  echo.
  echo   First time only: ask your faculty for the TestZen server address
  echo   ^(example: https://192.168.1.10:3443^)
  set /p "ORIGIN=  Server address: "
)
if not defined ORIGIN goto :eof
set "T2=!ORIGIN:~0,4!"
if /i not "!T2!"=="http" set "ORIGIN=http://!ORIGIN!"
>"%CFG%\server.txt" echo(!ORIGIN!
set "URL=!ORIGIN!/?x=!ID!"
set "BR="
for %%P in ("%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LocalAppData%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe") do (
  if not defined BR if exist %%P set "BR=%%~P"
)
if not defined BR (
  echo   Chrome or Edge was not found - opening your default browser instead.
  start "" "!URL!"
  goto :eof
)
start "" "!BR!" --app="!URL!" --start-fullscreen --user-data-dir="%CFG%\profile" --no-first-run --no-default-browser-check --ignore-certificate-errors --unsafely-treat-insecure-origin-as-secure="!ORIGIN!"
exit /b
