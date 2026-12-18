// Starts the kiosk server.  npm start  (or: PORT=4173 DATA_DIR=./data node server/start.mjs)
// With ELEVENLABS_API_KEY set (START TRIVIA.bat runs this through `infisical run`), Santa and
// MC Jingles also record lines with players' names. Without it, everything else works the same.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "./index.mjs";
import { findMusicDir } from "./music-dir.mjs";

const here = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.env.PORT ?? 4173);
const dataDir = process.env.DATA_DIR ?? join(here, "data");
const musicDir = findMusicDir(process.env, join(here, "music"));
const config = JSON.parse(readFileSync(join(here, "scripts/audio-config.json"), "utf8"));
const apiKey = process.env.ELEVENLABS_API_KEY;

const server = createServer({
  distDir: join(here, "dist"),
  dataDir,
  musicDir,
  voice: { apiKey, voices: config.voices, log: (m) => console.log(m) },
});
server.listen(port, "127.0.0.1", () => {
  console.log(`Trivia running at http://localhost:${port}  (scores saved in ${dataDir})`);
  console.log(
    apiKey
      ? "Name voices: ON (Santa and MC Jingles will say players' names while the PC is online)"
      : "Name voices: OFF (no ElevenLabs key; start with START TRIVIA.bat via Infisical to turn on)",
  );
  console.log(`Scoreboard music: put MP3s in ${musicDir}`);
  console.log("Leave this window open during the party. Press Ctrl+C to stop.");
});
