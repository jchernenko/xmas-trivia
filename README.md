# Totally 90's Xmas Trivia

A touchscreen trivia station for a 90's-Christmas house party. Guests walk up to the scoreboard, pick a category (General 90's, Music, TV & Movies, 90's Christmas, or Mixtape, which draws from all four), play a 15-question timed round, and put their initials on the board. Win95-meets-Christmas look. Runs fully offline: questions and voice audio are bundled at build time.

See `SPEC.md` for the full scope.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:5173
```

Other scripts:

| Script                           | What it does                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------- |
| `npm run build` / `npm start`    | Production build, then serve it on http://localhost:4173                        |
| `npm run typecheck` / `npm test` | TypeScript check / unit tests (scoring, scoreboard)                             |
| `npm run check:questions`        | Validate every question bank in `src/data/questions`                            |
| `npm run audio:voices`           | List ElevenLabs voices on the account                                           |
| `npm run audio:audition`         | Generate one sample line per voice in `scripts/audio-config.json` → `audition/` |
| `npm run audio:host` | Santa + MC Jingles lines (`src/data/lines.json`) → `src/assets/audio/host/` |
| `npm run audio:quips` | Question-specific Santa/elf quips (`src/data/quips.json`) → `src/assets/audio/host/` |
| `npm run audio:questions` | MC Jingles reads every question → `src/assets/audio/prompt/`; comic voices read Music "voice" scripts → `src/assets/audio/voice/` |

Audio scripts skip files that already exist, so re-running only pays for new lines. Delete a file to regenerate it.

## Content

- **Questions:** `src/data/questions/<category>.json`. Types: `mc` (multiple choice), `voice` (AI voice reads `script`; shown as text if no recording), `clip` (song intro from `src/assets/audio/clips/<audio>`; skipped until the file exists).
- **Hosts:** Santa opens each round, interjects (3-in-a-row streak, 3 wrong in a row, halfway) and gives the nice/naughty verdict. His elf MC Jingles reads every question and reacts to answers. Their lines are in `src/data/lines.json`; every line is also shown as a subtitle, which is the fallback when a recording is missing.
- **Quips:** 38 questions have their own joke (a Nice and a Naughty version) in `src/data/quips.json`. It plays right after the answer, in place of the usual reaction. Record with `npm run audio:quips`.
- **Kids' Corner:** a 🧸 button on the scoreboard opens two age groups, Little Elves (4–7) and Big Elves (8–12), each with its own questions (`kidslittle.json`, `kidsbig.json`) and scoreboard. Kids' rounds are 10 questions at 25 seconds each, always Nice, with gentle Santa/elf lines (`src/data/lines-kids.json`) and no quips. For Little Elves, MC Jingles reads each answer choice aloud and its button lights up (`src/assets/audio/choice/`).
- **Nice / Naughty mode:** players pick it on the category screen. Switching to Naughty asks a quick grown-up math question (e.g. 17 × 6). It resets to Nice whenever the kiosk returns to the scoreboard, and a 😈 shows in the taskbar while it's on. It swaps Santa and MC Jingles to the R-rated lines in `src/data/lines-naughty.json` (questions don't change).
- **Voices:** set `voices.santa`, `voices.elf` and `styleVoices` in `scripts/audio-config.json`.
- **Running the audio scripts in a Claude Code cloud session:** prefix with `NODE_USE_ENV_PROXY=1` so Node's `fetch` goes through the sandbox proxy, and set `ELEVENLABS_API_KEY=proxy-injected`. The proxy supplies the real key.

## Env vars

| Name                 | Used by                  | Notes                                              |
| -------------------- | ------------------------ | -------------------------------------------------- |
| `VITE_ADMIN_PIN`     | kiosk app, at build time | Admin panel PIN. Defaults to `1225`. Not a secret. |
| `ELEVENLABS_API_KEY` | `audio:*` scripts only   | In Infisical (`dev`). Never bundled into the app.  |

## At the party (Windows 10 kiosk)

1. Install Node 22 on the PC, copy the repo over, run `npm ci && npm run build`.
2. Start the server: `npm start`.
3. Open Edge full screen: `msedge --kiosk http://localhost:4173 --edge-kiosk-type=fullscreen`.

**Admin panel:** hold the taskbar clock for 3 seconds, then enter the PIN. From there you can mute, export or reset scores, and disable a bad question.

Scores live in the kiosk browser's local storage. Export them before clearing browser data.
