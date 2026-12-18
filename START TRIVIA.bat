@echo off
rem Totally 90's Xmas Trivia: starts the game server, then opens Edge full screen.
rem Double-click this file on the kiosk PC. To quit: Alt+F4 in Edge, then close the server window.
title Totally 90's Xmas Trivia
cd /d "%~dp0"

where node >nul 2>&1 || (echo Node.js is not installed. Install Node 22 from nodejs.org, then try again. & pause & exit /b 1)
rem Get the latest version from GitHub (skipped quietly if offline or if files were edited here).
rem The pull can change this very file, so it then restarts itself from the fresh copy.
if "%~1"=="--updated" goto updated
set GIT_TERMINAL_PROMPT=0
set LOCK_BEFORE=
where git >nul 2>&1 && if exist .git (
  echo Checking for updates...
  for /f %%h in ('git rev-parse HEAD:package-lock.json 2^>nul') do set LOCK_BEFORE=%%h
  git pull --ff-only --quiet && (echo Got the latest version.) || (echo Could not update, so using the version already here.)
  call "%~f0" --updated
  exit /b
)
:updated
set LOCK_AFTER=
for /f %%h in ('git rev-parse HEAD:package-lock.json 2^>nul') do set LOCK_AFTER=%%h
if defined LOCK_BEFORE if not "%LOCK_BEFORE%"=="%LOCK_AFTER%" (echo The update needs new packages: installing... & call npm ci || (pause & exit /b 1))

if not exist node_modules (echo First run: installing... & call npm ci || (pause & exit /b 1))

rem "Name that tune" clips: copy the latest from OneDrive\Xmas Trivia Songs\clips (skipped quietly
rem if OneDrive isn't here). Songs aren't in GitHub, so this is how the kiosk gets them.
node scripts\trim-clips.mjs --copy-only

rem Name voices: the ElevenLabs key comes from Infisical (never stored in this folder).
rem One-time setup on this PC: install the Infisical CLI, then run "infisical login" and
rem "infisical init" in this folder. Change INFISICAL_ENV if your key is in another environment.
set INFISICAL_ENV=prod
rem "infisical init" writes .infisical.json (older CLI) or .infisical.yaml (newer CLI).
set INFISICAL_LINKED=
if exist .infisical.json set INFISICAL_LINKED=1
if exist .infisical.yaml set INFISICAL_LINKED=1
where infisical >nul 2>&1 && if defined INFISICAL_LINKED (
  echo Starting with name voices ^(Infisical, %INFISICAL_ENV%^)...
  start "Trivia server - leave this open" cmd /k infisical run --env=%INFISICAL_ENV% -- npm start
  goto started
)
echo Infisical isn't set up here, so starting WITHOUT name voices. Everything else works.
start "Trivia server - leave this open" cmd /k npm start
:started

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
start "" msedge --kiosk http://localhost:4173 --edge-kiosk-type=fullscreen --no-first-run --autoplay-policy=no-user-gesture-required
exit /b 0
