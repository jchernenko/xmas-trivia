# Project spec

## What it is
A touchscreen trivia station for a 90's-Christmas-themed house party (~20 guests). Guests walk up, see the scoreboard, pick a category, play a quick 15-question round, and enter their name to get on the board.

## Type
- [x] **Prototype**: one-night event, no real users' personal data (first names or nicknames only, up to 10 letters). Simplest stack, lighter rules (secrets and spend limits still apply).

Runs on an all-in-one touchscreen PC (Windows 10, with speakers) as a local web app in Edge/Chrome kiosk mode. **Must work fully offline at the party**: all questions, audio and voice lines are generated ahead of time and bundled into the app. The one exception is name voices, which use the internet when available and quietly fall back to generic lines when not.

## v1 features
1. **Attract / scoreboard screen**: rotating top-10 boards (overall + per category), falling snow, "TOUCH TO PLAY". Returns here after ~60s of no touches.
2. **Category pick + round**: 4 categories: General 90's, Music, TV & Movies, 90's Christmas, plus **Mixtape** (draws from all four, its own board). 15 random questions per round (same for everyone, so scores compare directly; max 3,000), 4 answer buttons, 15s timer, speed-based scoring, no repeats within a round.
3. **Music round question types** (mixed in one round):
   - *Clip*: plays a ~5s intro from a guest-supplied MP3 → guess song/artist (multiple choice).
   - *Voice*: Santa, in a comic style (deadpan, butler, dramatic, trailer), reads an overly literal description of the song, never the lyrics → guess the song.
   - *Standard* multiple choice.
4. **Santa + elf hosts**: Santa opens each round and introduces his elf **MC Jingles**, interjects on streaks / cold runs / halfway, and gives an end-of-round verdict by score (perfect / great / nice list / so close / coal; kids get nice-or-naughty). MC Jingles reads every question aloud (answers allowed while he reads; the clock starts when he finishes) and reacts ("Booyah!", "As if!"). All lines also shown as subtitles. **Nice / Naughty mode** (picked on the category screen; Naughty needs a grown-up math check like 4 × 3; resets to Nice on the scoreboard; 😈 in the taskbar when on) swaps in R-rated host lines for the grown-ups: innuendo, swearing, roasting, and telling people to go get a drink (never assuming they're drunk). Never hateful.
5. **Name entry + admin**: on-screen keyboard for a name of up to 10 letters with a family-friendly filter; hidden admin panel (hold the taskbar clock 3s + PIN) to mute, remove a score, reset/export scores, disable a bad question.

6. **Kids' Corner**: Little Elves (4–7) and Big Elves (8–12), each with ~80 easy questions (Christmas classics, today's kids' shows/movies, games & toys, animals & winter) and its own scoreboard. 10 questions, 25 s each, always Nice, encouraging lines; both age groups hear every answer choice read aloud. Kids' scores stay off the grown-up Overall board.

7. **Name voices**: with the kiosk PC online and the ElevenLabs key provided by Infisical, the local server records each player's name into Santa's champion line, MC Jingles' heckles, the awards call-out and kids' praise (cached; 15 s timeout; generic lines as fallback; family-friendly filter before anything is sent).

## Out of scope for v1
- Live AI calls during the party (everything is pre-generated)
- Multiplayer / head-to-head, phones joining, user accounts
- Hosting it online

## Data
- `src/data/questions/<category>.json` (bundled): id, category, type (`mc` | `clip` | `voice`), prompt, choices[4], answer, fact, script?, voiceStyle?, audio?
- `scores` (saved to `data/state.json` by the kiosk server, with a browser copy; exportable as JSON): name, category, score, correct, timestamp
- Target pool: ~70 questions per category so 15-question rounds rarely repeat (Music: standard + ~15 voice, + clips if supplied)

## Auth
None for players. Admin panel behind a hidden gesture + PIN (it's a party, not a bank).

## Design
Agreed: **Windows 95 meets Christmas.** Teal desktop with pixel snow, beveled gray windows with red/green/navy title bars, a taskbar with a 🎅 Start button, pixel fonts (Press Start 2P for titles, VT323 for body, bundled for offline), and a green-on-black high-score table. Big touch targets, at least 11vh answer buttons.

## AI
Build-time only, run as scripts on a dev machine, never on the kiosk:
- **Claude**: draft question banks and host lines; every question is human-reviewed before it ships (AI trivia confidently gets dates wrong).
- **ElevenLabs**: TTS for host lines and lyric readings, saved as MP3s.
- API keys in Infisical (`dev` env), read only by the generation scripts. Generated audio is cached; scripts skip files that already exist so spend stays small.

## Notes
- Party is ~2 weeks out (mid-December 2026). Leave time for a full test run on the actual PC.
- Music clips: owner supplies MP3s for private party use; a script trims them to short intros.
