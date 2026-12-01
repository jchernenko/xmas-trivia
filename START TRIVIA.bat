@echo off
rem Totally 90's Xmas Trivia: starts the game server, then opens Edge full screen.
rem Double-click this file on the kiosk PC. To quit: Alt+F4 in Edge, then close the server window.
title Totally 90's Xmas Trivia
cd /d "%~dp0"

where node >nul 2>&1 || (echo Node.js is not installed. Install Node 22 from nodejs.org, then try again. & pause & exit /b 1)
if not exist node_modules (echo First run: installing... & call npm ci || (pause & exit /b 1))

start "Trivia server - leave this open" cmd /k npm start

echo Starting the game, one moment...
set /a tries=0
:wait
timeout /t 2 /nobreak >nul
set /a tries+=1
curl -s -o nul http://localhost:4173/api/state && goto ready
if %tries% lss 60 goto wait
echo The game server did not start. Check the "Trivia server" window for errors.
pause
exit /b 1

:ready
start "" msedge --kiosk http://localhost:4173 --edge-kiosk-type=fullscreen --no-first-run
exit /b 0
