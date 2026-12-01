# Project spec

## What it is
A touchscreen trivia station for a 90's-Christmas-themed house party (~20 guests). Guests walk up, see the scoreboard, pick a category, play a quick 10-question round, and enter their initials to get on the board.

## Type
- [x] **Prototype**: one-night event, no real users' personal data (3-letter initials only). Simplest stack, lighter rules (secrets and spend limits still apply).

Runs on an all-in-one touchscreen PC (Windows 10, with speakers) as a local web app in Edge/Chrome kiosk mode. **Must work fully offline at the party**: all questions, audio and voice lines are generated ahead of time and bundled into the app.

## v1 features
1. **Attract / scoreboard screen**: rotating top-10 boards (overall + per category), falling snow, "TOUCH TO PLAY". Returns here after ~60s of no touches.
2. **Category pick + round**: 4 categories: General 90's, Music, TV & Movies, 90's Christmas (bonus). 10 random questions per round, 4 answer buttons, 15s timer, speed-based scoring, no repeats within a round.
3. **Music round question types** (mixed in one round):
   - *Clip*: plays a ~5s intro from a guest-supplied MP3 → guess song/artist (multiple choice).
   - *Lyric voice*: an ElevenLabs voice reads lyrics in a comically wrong style (e.g. deadpan butler) → guess the song.
   - *Standard* multiple choice.
4. **Host voice**: pre-generated ElevenLabs lines for round start, correct/wrong reactions, and results ("Booyah!", "As if!").
5. **Initials entry + admin**: arcade-style 3-letter picker; hidden admin panel (e.g. long-press a corner + PIN) to reset scores, disable a bad question, export scores.

## Out of scope for v1
- Live AI calls during the party (everything is pre-generated)
- Multiplayer / head-to-head, phones joining, user accounts
- Hosting it online

## Data
- `questions.json` (bundled): id, category, type (`mc` | `clip` | `lyric`), prompt, choices[4], answerIndex, audioFile?, enabled
- `scores` (browser localStorage on the kiosk, exportable as JSON): initials, category, score, timestamp
- Target pool: ~50 questions per category (Music: ~15 clips, ~15 lyric voice, ~20 standard)

## Auth
None for players. Admin panel behind a hidden gesture + PIN (it's a party, not a bank).

## Design
TBD: to be agreed before building UI. Proposed: Windows 95 / early-web meets Christmas (see conversation).

## AI
Build-time only, run as scripts on a dev machine, never on the kiosk:
- **Claude**: draft question banks and host lines; every question is human-reviewed before it ships (AI trivia confidently gets dates wrong).
- **ElevenLabs**: TTS for host lines and lyric readings, saved as MP3s.
- API keys in Infisical (`dev` env), read only by the generation scripts. Generated audio is cached; scripts skip files that already exist so spend stays small.

## Notes
- Party is ~2 weeks out (mid-December 2026). Leave time for a full test run on the actual PC.
- Music clips: owner supplies MP3s for private party use; a script trims them to short intros.
