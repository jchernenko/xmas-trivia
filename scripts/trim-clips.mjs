// "Name that tune" clips: cuts your full songs into short intros and puts them in the game.
// Run: npm run audio:clips
//
// Songs and clips live in OneDrive, so every computer signed into it (laptop, PC, kiosk) shares
// them: OneDrive\Xmas Trivia Songs\songs (your full songs) and ...\clips (the cut intros).
// Without OneDrive, the songs/ folder in the game is used instead. Set TRIVIA_SONGS_HOME to use
// another shared folder. Songs and clips are never committed (the repo is public).
//
//   1. Drop full songs into the songs folder. MP3, M4A, WAV or FLAC. Any name containing the song
//      title works ("Natalie Imbruglia - Torn (Official).mp3"; "&" counts as "and"), or name it after its clip (torn.mp3).
//   2. Run the script. New songs are cut to their intro (clip.start / clip.seconds on the question in
//      src/data/questions/music.json, default 8 s from the start), faded and levelled so no song is
//      louder than Santa. Change a question's timing and the next run recuts that clip by itself.
//   3. Every clip is copied into src/assets/audio/clips/ for the game, and missing songs are listed.
//
// Cutting needs ffmpeg (Windows: winget install Gyan.FFmpeg). Just copying clips doesn't.
//   --copy-only   only copy clips into the game, quietly, never fail (START TRIVIA.bat uses this)
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { join, parse } from "node:path";
import { fileURLToPath } from "node:url";

const copyOnly = process.argv.includes("--copy-only");
const root = fileURLToPath(new URL("..", import.meta.url));
const gameDir = join(root, "src/assets/audio/clips");
const localSongs = join(root, "songs");
const qdir = join(root, "src/data/questions");
const SECONDS = 8;
const FADE_IN = 0.3;
const FADE_OUT = 1;
const SOURCE = /\.(mp3|m4a|wav|flac|ogg)$/i;
const FOLDER = "Xmas Trivia Songs";

/** The shared folder: TRIVIA_SONGS_HOME, or "Xmas Trivia Songs" in OneDrive (created if missing). */
function findHome() {
  if (process.env.TRIVIA_SONGS_HOME) return process.env.TRIVIA_SONGS_HOME;
  const od = [process.env.OneDrive, process.env.OneDriveConsumer, process.env.OneDriveCommercial]
    .filter(Boolean)
    .find((d) => existsSync(d));
  return od ? join(od, FOLDER) : null;
}
const home = findHome();
const songDirs = [home && join(home, "songs"), localSongs].filter(Boolean);
const clipDir = home ? join(home, "clips") : gameDir;
const manifestFile = join(clipDir, "clips.json");

const stat = (p) => {
  try {
    return statSync(p);
  } catch {
    return null;
  }
};
/** Needs copying: missing, or the source differs (a recut clip of the same length has the same size). */
const stale = (from, to) => {
  const a = stat(from);
  const b = stat(to);
  return !b || a.size !== b.size || a.mtimeMs > b.mtimeMs;
};
const mp3s = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".mp3")) : []);

/** Copy clips into the game where missing or changed. Returns how many were copied. */
function copyIntoGame() {
  if (clipDir === gameDir) return 0;
  let n = 0;
  for (const f of mp3s(clipDir)) {
    const from = join(clipDir, f);
    const to = join(gameDir, f);
    if (!stale(from, to)) continue;
    try {
      copyFileSync(from, to); // a OneDrive "online-only" file downloads here (needs internet)
      n++;
    } catch (e) {
      if (!copyOnly) console.error(`  FAIL  copying ${f}: ${e.message}`);
    }
  }
  return n;
}

mkdirSync(gameDir, { recursive: true });

if (copyOnly) {
  try {
    if (home && existsSync(clipDir)) {
      const n = copyIntoGame();
      console.log(`Song clips: ${n ? `${n} updated from` : "up to date with"} ${clipDir}`);
    }
  } catch {
    // Never stop the game from starting over clips.
  }
  process.exit(0);
}

for (const d of [...songDirs, clipDir]) mkdirSync(d, { recursive: true });

// With a shared folder: copy songs and clips that are only on this computer into it, so the other
// computers get them too. (Nothing is deleted here; the local copies can go once they're shared.)
if (home) {
  const share = (from, to, files) => {
    let n = 0;
    for (const f of files) {
      if (!existsSync(join(to, f))) {
        copyFileSync(join(from, f), join(to, f));
        n++;
      }
    }
    return n;
  };
  const songs = existsSync(localSongs) ? readdirSync(localSongs).filter((f) => SOURCE.test(f)) : [];
  const s = share(localSongs, join(home, "songs"), songs);
  const c = share(gameDir, clipDir, mp3s(gameDir));
  if (s || c) console.log(`Copied ${s} song(s) and ${c} clip(s) from this computer into ${home}\n`);
}

const clips = readdirSync(qdir)
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(join(qdir, f), "utf8")))
  .filter((q) => q.type === "clip");
const timing = (q) => ({ start: q.clip?.start ?? 0, seconds: q.clip?.seconds ?? SECONDS });

// How each clip was cut, so a changed start or length gets recut automatically.
let manifest = {};
try {
  manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
} catch {
  // none yet
}

// Match each song file to a clip: any name containing the title. The longest title wins, so
// "Stay (I Missed You)" beats a shorter title hidden inside it. The shared folder wins over songs/.
// "&" counts as "and", so "Sex & Candy" matches "Sex and Candy".
const simple = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
const sources = new Map();
for (const dir of songDirs) {
  for (const f of existsSync(dir) ? readdirSync(dir).filter((x) => SOURCE.test(x)) : []) {
    const name = simple(parse(f).name);
    let best = null;
    let bestLen = 0;
    for (const q of clips) {
      for (const key of [simple(parse(q.audio).name), simple(q.clip?.title ?? "")]) {
        if (key && name.includes(key) && key.length > bestLen) {
          best = q;
          bestLen = key.length;
        }
      }
    }
    if (!best) console.log(`  ??    ${f}: doesn't match any song in the list (rename it, e.g. torn.mp3)`);
    else if (!sources.has(best.audio)) sources.set(best.audio, join(dir, f));
  }
}

let ffmpeg;
function findFfmpeg() {
  // On the PATH, or where winget puts it: a terminal opened before the install (e.g. inside an
  // already-running VS Code) doesn't see the new PATH yet.
  const works = (cmd) => {
    try {
      execFileSync(cmd, ["-version"], { stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  };
  if (works("ffmpeg")) return "ffmpeg";
  const pkgs = join(process.env.LOCALAPPDATA ?? "", "Microsoft/WinGet/Packages");
  if (!existsSync(pkgs)) return null;
  for (const pkg of readdirSync(pkgs).filter((d) => d.toLowerCase().includes("ffmpeg"))) {
    for (const build of readdirSync(join(pkgs, pkg))) {
      const exe = join(pkgs, pkg, build, "bin", "ffmpeg.exe");
      if (existsSync(exe) && works(exe)) return exe;
    }
  }
  return null;
}

const missing = [];
let made = 0;
let kept = 0;
let noFfmpeg = 0;
for (const q of clips) {
  const out = join(clipDir, q.audio);
  const want = timing(q);
  const have = manifest[q.audio];
  if (existsSync(out)) {
    // A clip from before the manifest existed was cut with its current timing.
    if (!have) manifest[q.audio] = want;
    if (!have || (have.start === want.start && have.seconds === want.seconds)) {
      kept++;
      continue;
    }
  }
  const src = sources.get(q.audio);
  if (!src) {
    if (existsSync(out)) {
      console.log(`  keep  ${q.audio}: timing changed, but its song isn't here to recut`);
      kept++;
    } else missing.push(q);
    continue;
  }
  ffmpeg ??= findFfmpeg();
  if (!ffmpeg) {
    noFfmpeg++;
    continue;
  }
  try {
    execFileSync(ffmpeg, [
      "-loglevel", "error", "-y",
      "-ss", String(want.start), "-t", String(want.seconds), "-i", src,
      "-vn", "-map_metadata", "-1",
      "-af", [
        `afade=t=in:d=${FADE_IN}`,
        `afade=t=out:st=${want.seconds - FADE_OUT}:d=${FADE_OUT}`,
        "loudnorm=I=-16:TP=-1.5:LRA=11",
      ].join(","),
      "-ar", "44100", "-ac", "2", "-b:a", "128k",
      out,
    ]);
    manifest[q.audio] = want;
    made++;
    console.log(`  ok    ${q.audio}  (${parse(src).base}, ${want.start}s to ${want.start + want.seconds}s)`);
  } catch (e) {
    console.error(`  FAIL  ${q.audio} from ${parse(src).base}: ${String(e.stderr || e.message).trim()}`);
  }
}
writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + "\n");
const copied = copyIntoGame();

console.log(`\nSongs and clips: ${home ?? localSongs}`);
console.log(`${made} cut, ${kept} already done, ${missing.length} missing (of ${clips.length}).`);
if (copied) console.log(`${copied} clip(s) copied into the game.`);
if (noFfmpeg) {
  console.log(`${noFfmpeg} song(s) waiting to be cut: install ffmpeg (winget install Gyan.FFmpeg).`);
}
if (missing.length) {
  console.log(`\nStill needed in ${songDirs[0]}:`);
  const w = Math.max(...missing.map((q) => q.audio.length));
  for (const q of missing) {
    console.log(`  ${q.audio.padEnd(w)}  ${q.clip?.title} - ${q.clip?.artist}  (${q.difficulty})`);
  }
}
