// Cuts your full songs into short intros for the "Name that tune" questions. Run: npm run audio:clips
//   1. Put the full songs in the songs/ folder (never committed). MP3, M4A, WAV or FLAC.
//      Any name containing the song title works ("Natalie Imbruglia - Torn (Official).mp3"),
//      or name it after its clip, e.g. torn.mp3. Case, spaces and punctuation don't matter.
//   2. Run the script. Each intro is cut to a few seconds, faded in and out, and levelled so no
//      song is louder than Santa. Results go to src/assets/audio/clips/ (also never committed).
//   3. It lists any songs still missing. Questions without a clip are skipped in the game.
// Needs ffmpeg (Windows: winget install Gyan.FFmpeg). Existing clips are skipped; delete one to redo
// it, e.g. after changing its "clip.start" (seconds into the song) or "clip.seconds" (length,
// default 8) in src/data/questions/music.json.
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, parse } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const songsDir = join(root, "songs");
const outDir = join(root, "src/assets/audio/clips");
const qdir = join(root, "src/data/questions");
const SECONDS = 8;
const FADE_IN = 0.3;
const FADE_OUT = 1;
const SOURCE = /\.(mp3|m4a|wav|flac|ogg)$/i;

// ffmpeg on the PATH, or where winget puts it: a terminal opened before the install (e.g. inside
// an already-running VS Code) doesn't see the new PATH yet.
function findFfmpeg() {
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
const ffmpeg = findFfmpeg();
if (!ffmpeg) {
  console.error("ffmpeg isn't installed. On Windows: winget install Gyan.FFmpeg (then restart VS Code or the terminal).");
  process.exit(1);
}
mkdirSync(songsDir, { recursive: true });
mkdirSync(outDir, { recursive: true });

const simple = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const clips = readdirSync(qdir)
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(join(qdir, f), "utf8")))
  .filter((q) => q.type === "clip");

// Match each song file to a clip: "torn.mp3", or any name containing the title, like
// "Spice Girls - Wannabe (Official Music Video).mp3". If a file could match several clips, the
// longest title wins (so "Stay (I Missed You)" beats a shorter title hidden inside it).
const sources = new Map();
for (const f of readdirSync(songsDir).filter((x) => SOURCE.test(x))) {
  const name = simple(parse(f).name);
  let best = null;
  let bestLen = 0;
  for (const q of clips) {
    for (const key of [simple(parse(q.audio).name), simple(q.clip?.title ?? "")]) {
      if (key && (name === key || name.includes(key)) && key.length > bestLen) {
        best = q;
        bestLen = key.length;
      }
    }
  }
  if (!best) console.log(`  ??    ${f}: doesn't match any song in the list (rename it, e.g. torn.mp3)`);
  else if (sources.has(best.audio)) console.log(`  ??    ${f}: ${sources.get(best.audio)} is already used for ${best.audio}`);
  else sources.set(best.audio, f);
}

const missing = [];
let made = 0;
let kept = 0;
for (const q of clips) {
  const out = join(outDir, q.audio);
  if (existsSync(out)) {
    kept++;
    continue;
  }
  const src = sources.get(q.audio);
  if (!src) {
    missing.push(q);
    continue;
  }
  const start = q.clip?.start ?? 0;
  const seconds = q.clip?.seconds ?? SECONDS;
  try {
    execFileSync(ffmpeg, [
      "-loglevel", "error", "-y",
      "-ss", String(start), "-t", String(seconds), "-i", join(songsDir, src),
      "-vn", "-map_metadata", "-1",
      "-af", [
        `afade=t=in:d=${FADE_IN}`,
        `afade=t=out:st=${seconds - FADE_OUT}:d=${FADE_OUT}`,
        "loudnorm=I=-16:TP=-1.5:LRA=11",
      ].join(","),
      "-ar", "44100", "-ac", "2", "-b:a", "128k",
      out,
    ]);
    made++;
    console.log(`  ok    ${q.audio}  (${src}, ${start}s to ${start + seconds}s)`);
  } catch (e) {
    console.error(`  FAIL  ${q.audio} from ${src}: ${String(e.stderr || e.message).trim()}`);
  }
}

console.log(`\n${made} cut, ${kept} already done, ${missing.length} missing (of ${clips.length}).`);
if (missing.length) {
  console.log(`\nStill needed in ${songsDir}:`);
  const w = Math.max(...missing.map((q) => q.audio.length));
  for (const q of missing) {
    console.log(`  ${q.audio.padEnd(w)}  ${q.clip?.title} - ${q.clip?.artist}  (${q.difficulty})`);
  }
}
