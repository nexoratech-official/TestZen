@echo off
title TestZen - install coding languages
echo.
echo   Installing Python, Java (JDK) and C/C++ (GCC) for TestZen coding questions.
echo   Needs internet ONE time. JavaScript, SQL, MongoDB, HTML and CSS are already built in.
echo.
winget --version >nul 2>nul
if errorlevel 1 (
  echo   "winget" was not found. Install "App Installer" from the Microsoft Store, or install by hand:
  echo     Python 3, a JDK ^(17 or newer^) and MinGW-w64 / WinLibs ^(gcc, g++^). Tick "Add to PATH".
  echo   Offline option: put portable copies in the "compilers" folder next to server.js.
  pause
  exit /b 1
)
winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
winget install -e --id EclipseAdoptium.Temurin.21.JDK --accept-package-agreements --accept-source-agreements
winget install -e --id BrechtSanders.WinLibs.POSIX.UCRT --accept-package-agreements --accept-source-agreements
echo.
echo   Done. CLOSE this window, then start TestZen again ^(START-TestZen-Admin.bat^) so the new tools are found.
pause
