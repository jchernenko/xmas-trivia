# Totally 90's Xmas Trivia

A touchscreen trivia station for a 90's-Christmas house party. Guests walk up to the scoreboard, pick a category (General 90's, Music, TV & Movies, 90's Christmas, or Mixtape, which draws from all four), play a 15-question timed round, and put their name on the board. Win95-meets-Christmas look. Runs fully offline: questions and voice audio are bundled at build time.

See `SPEC.md` for the full scope.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:5173
```

Other scripts:

| Script                           | What it does                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------- |
| `npm start` | Build, then run the kiosk server on http://localhost:4173 (scores saved to `data/`) |
| `npm run typecheck` / `npm test` | TypeScript check / unit tests (scoring, scoreboard)                             |
| `npm run check:questions`        | Validate every question bank in `src/data/questions`                            |
| `npm run audio:voices`           | List ElevenLabs voices on the account                                           |
| `npm run audio:audition`         | Generate one sample line per voice in `scripts/audio-config.json` → `audition/` |
| `npm run audio:host` | Santa + MC Jingles lines (`src/data/lines.json`) → `src/assets/audio/host/` |
| `npm run audio:quips` | Question-specific Santa/elf quips (`src/data/quips.json`) → `src/assets/audio/host/` |
| `npm run audio:scenes` | Record and mix the movie scenes (needs ffmpeg) → `src/assets/audio/scene/` |
| `npm run audio:questions` | MC Jingles reads every question → `src/assets/audio/prompt/`; Santa reads Music "voice" scripts (in the question's style) → `src/assets/audio/voice/` |
| `npm run audio:clips` | "Name that tune": cut new songs from `OneDrive\Xmas Trivia Songs` into intros (needs ffmpeg), copy all clips into the game, list the songs still missing |

Audio scripts skip files that already exist, so re-running only pays for new lines. Delete a file to regenerate it.

## Content

- **Questions:** `src/data/questions/<category>.json`. Types: `mc` (multiple choice), `voice` (AI voice reads `script`; shown as text if no recording), `clip` (song intro from `src/assets/audio/clips/<audio>`; skipped until the file exists), `scene` (see below). Questions about the same song share a `song` key, and a round never asks about the same song twice.
- **🎵 Name that tune:** 50 Music questions (`type: "clip"`) play an 8-second song intro after MC Jingles asks the question (his lines record with `npm run audio:questions`; until then the prompt just shows on screen): name the song, the artist, the movie it's from, or what it samples. At most 3 per round. The repo is public, so songs never go in Git. They live in **OneDrive**, so every computer signed into it (laptop, PC, kiosk) shares them:
  1. Drop full songs into `OneDrive\Xmas Trivia Songs\songs` (MP3, M4A, WAV or FLAC). Any filename containing the song title works, e.g. `Natalie Imbruglia - Torn (Official Video).mp3`. "&" counts as "and".
  2. Run `npm run audio:clips` (cutting needs ffmpeg: `winget install Gyan.FFmpeg`). It cuts, fades and levels each new intro into `OneDrive\Xmas Trivia Songs\clips`, copies every clip into the game (`src/assets/audio/clips/`), and lists the songs still missing, with title and artist.
  3. Timing: set `clip.start` (seconds into the song) and `clip.seconds` (length, default 8) on the question in `music.json`. The next run recuts any clip whose timing changed (`clips.json` in the clips folder records how each was cut).
  4. On another computer, `npm run audio:clips` just copies the clips in (no ffmpeg needed unless there's something to cut). `START TRIVIA.bat` does that copy on every start. On the kiosk, right-click the `Xmas Trivia Songs` folder → **Always keep on this device**, so it works offline.

  Without OneDrive, a `songs/` folder in the game folder works the same way (set `TRIVIA_SONGS_HOME` to use another shared folder). A question whose clip is missing is simply skipped.
- **Hosts:** Santa opens each round, interjects (3-in-a-row streak, 3 wrong in a row, halfway) and gives an end-of-round verdict in five levels: perfect (15/15), great (12+), nice list (9+), so close (6+) and coal. The name screen shows the level as a heading. A perfect score always gets a sung serenade, and about 1 coal round in 3 gets a sung coal carol, both in Santa's singing voice (`voices.singer` in `scripts/audio-config.json`, lyrics under `singer` in the line files, played at normal speed). Kids rounds keep a gentle nice/naughty verdict. His elf MC Jingles reads every question and reacts to answers. Their lines are in `src/data/lines.json`; every line is also shown as a subtitle, which is the fallback when a recording is missing.
- **🎭 Movie scenes:** Santa and MC Jingles ("the North Pole Players") act out famous movie scenes in their own words, never the real scripts, over a sound-effect bed; players name the movie. Each has a Nice and a Naughty take, stored on the question (`type: "scene"`). At most 2 per round. A scene only appears once recorded with `npm run audio:scenes`, which needs **ffmpeg** installed to mix the voices and sound bed.
- **Quips:** 38 questions have their own joke (a Nice and a Naughty version) in `src/data/quips.json`. It plays right after the answer, in place of the usual reaction. Record with `npm run audio:quips`.
- **Kids' Corner:** a 🧸 button on the scoreboard opens two age groups, Little Elves (4–7) and Big Elves (8–12), each with its own questions (`kidslittle.json`, `kidsbig.json`) and scoreboard. Kids' rounds are 10 questions at 25 seconds each, always Nice, with gentle Santa/elf lines (`src/data/lines-kids.json`) and no quips. In both age groups, MC Jingles reads each answer choice aloud and its button lights up (`src/assets/audio/choice/`).
- **Snowball:** one random question per round (never the first two or the last) is worth double, announced by Santa.
- **Ask an Elf:** once per round, a 50/50 button takes away two wrong answers.
- **New Champion alert:** taking #1 on a board from someone else sets off a fanfare, a flashing banner and Santa.
- **Heckles:** while nobody's playing, MC Jingles calls people over about every 3–4 minutes and shows the champ to beat. Heckles are always clean (there's no naughty version), and the admin panel can turn them off.
- **Awards ceremony:** in the admin panel, start the North Pole Trivia Awards (Nice or Naughty script). Santa presents each category champion, Most Rounds Played, the Lump of Coal (lowest grown-up score, never a kid) and the Grand Champion. Tap to skip ahead. Script: `src/data/ceremony.json`.
- **Names:** players type a name of up to 10 letters on an on-screen keyboard. A family-friendly filter blocks rude names ("Santa says: try a nicer name!"), and the admin panel can remove any score that slips through.
- **Name voices (needs internet):** when a player saves their name, the kiosk server asks ElevenLabs to record a few lines with it: Santa's champion alert ("Dave just took number one!"), MC Jingles' heckles ("Dave is the champ to beat!"), Santa's awards-ceremony call-out, and praise for kids. They're saved under `data/voices/` and recorded once per name, at about 50–150 credits a player. Every call has a 15-second timeout. If the PC is offline or ElevenLabs fails, the game just uses the generic lines. Rude names are never sent (the same filter as the name screen), and removing a name's last score in the admin panel deletes its recordings. Code: `server/voice.mjs`.
- **Scoreboard music:** put your own MP3s (or .m4a/.ogg/.wav) in `OneDrive\Xmas Trivia Songs\music` (created on the first start), so every computer signed into OneDrive plays the same songs. Without OneDrive, or while that folder is empty, a `music` folder inside the game folder is used instead (`MUSIC_DIR` overrides both). The server window shows which folder it's using; restart it after adding the first songs. On the kiosk, right-click the music folder and pick "Always keep on this device" so it plays offline. They play shuffled, quietly, only on the scoreboard. The music dips while MC Jingles heckles and fades out the moment a game starts, so it never plays over questions, scenes or clips. The folder isn't in Git. Turn it on or off in the admin panel.
- **Volume:** tap the 🔊 speaker in the taskbar for a volume slider, a Mute box and a Music box (background music on/off, same as the admin panel switch). It controls every sound, including the music, and is remembered. The music plays on the scoreboard and the menus, quietly under the voices, and fades out when a round starts.
- **Running out of time:** in the last 5 seconds the timer bar turns red and pulses with a big countdown on it, and on about 4 questions in 10 MC Jingles hurries the player ("Tick tock!"; lines under `elf.hurry`). Never on the Blizzard finale. Settings: `LOW_TIME_MS` and `HURRY_RATE` in `src/game/host.ts`.
- **Pause for effect:** put `<break time="0.8s" />` in a host line, quip or ceremony line for a beat before a punchline (up to about 3 s). It shapes the recording only; subtitles drop it. Delete that line's MP3 and re-run its `npm run audio:*` script to re-record it.
- **Nice / Naughty mode:** players pick it on the category screen. Switching to Naughty asks a quick grown-up math question (a 2-to-5 times table, e.g. 4 × 3). It resets to Nice whenever the kiosk returns to the scoreboard, and a 😈 shows in the taskbar while it's on. It swaps Santa and MC Jingles to the R-rated lines in `src/data/lines-naughty.json` (questions don't change).
- **Voices:** set `voices.santa`, `voices.elf` and `voices.singer` in `scripts/audio-config.json`. Santa also reads the "song described" questions; their `voiceStyle` (dramatic, deadpan, butler, trailer) only changes his delivery. (`styleVoices` is no longer used.)
- **Running the audio scripts in a Claude Code cloud session:** prefix with `NODE_USE_ENV_PROXY=1` so Node's `fetch` goes through the sandbox proxy, and set `ELEVENLABS_API_KEY=proxy-injected`. The proxy supplies the real key.

## Env vars

| Name                 | Used by                  | Notes                                              |
| -------------------- | ------------------------ | -------------------------------------------------- |
| `VITE_ADMIN_PIN`     | kiosk app, at build time | Admin panel PIN. Defaults to `1225`. Not a secret. |
| `ELEVENLABS_API_KEY` | `audio:*` scripts, and the kiosk server for name voices | In Infisical (`dev` for the scripts, `prod` for the kiosk). Read only by Node, never sent to the browser. |

## At the party (Windows 10 kiosk)

1. Install Node 22 on the PC and copy the repo over.
2. **Song clips:** sign into OneDrive on the kiosk and set the `Xmas Trivia Songs` folder to **Always keep on this device** (right-click it). `START TRIVIA.bat` copies the clips into the game on every start.
3. **Set your own admin PIN** (the default, 1225, is easy to guess): create a file named `.env.local` in the project folder containing one line, `VITE_ADMIN_PIN=` followed by your 4 digits. It's read when the game is built and never committed.
4. Double-click **`START TRIVIA.bat`**. If the folder is a Git clone and the PC is online, it first pulls the latest version from GitHub (and reinstalls packages if they changed). Offline, or with local edits, it skips that and uses what's there. The first time, it installs everything. Then it starts the game server in its own window (leave it open) and opens Edge full screen on the game.
   - Manual alternative: `npm start`, then `msedge --kiosk http://localhost:4173 --edge-kiosk-type=fullscreen --autoplay-policy=no-user-gesture-required`.
5. Quit with a keyboard: Alt+F4 closes Edge, then close the server window.

**Before guests arrive:** test as much as you like, then open the admin panel and use **🗑️ Reset scores** (it asks to confirm, and keeps a dated backup of what it wiped).

**Kiosk PC checklist:** pause Windows Update for a week, set sleep and screen-off to Never, turn on Focus Assist so notifications don't pop over the game, set the volume high, and keep a USB keyboard hidden nearby.

**Turning on name voices (one-time, on the kiosk PC):**
1. Make sure the `ELEVENLABS_API_KEY` secret is in this app's Infisical project, in the **prod** environment (or change `INFISICAL_ENV` at the top of `START TRIVIA.bat`).
2. Install the Infisical CLI for Windows (see Infisical's CLI install docs), then in the game folder run `infisical login` and `infisical init` and pick this project.
3. Connect the PC to the Wi-Fi. `START TRIVIA.bat` now starts the server through Infisical, and the server window says **"Name voices: ON"**. If Infisical isn't set up, it says OFF and everything else works as normal.

**Scores are saved to disk** in `data/state.json`: every new score is written straight away, along with disabled questions and the "recently shown" list. They survive Edge crashing or closing (kiosk mode is a private window that forgets its own storage), a closed window and a reboot. A `.bak` copy of the previous version sits next to it, and "Reset scores" first saves a dated `scores-reset-*.json`. If the server is ever unreachable, the game keeps scores in the browser and sends them to the server on the next start. The server only listens on the PC itself (localhost), so nothing else on the Wi-Fi can reach it. To keep the scores after the party, copy the `data/` folder.

**Admin panel:** hold the taskbar clock for 3 seconds, then enter the PIN. From there you can remove a rude or test score, start the awards ceremony, turn heckles off, mute, export or reset scores, and disable a bad question.