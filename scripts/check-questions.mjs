// Validates every question bank in src/data/questions. Run: npm run check:questions
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../src/data/questions/", import.meta.url));
const CATEGORIES = {
  general: "gen",
  tvmovies: "tv",
  christmas: "xmas",
  music: "mus",
  kidslittle: "kl",
  kidsbig: "kb",
};
const TYPES = ["mc", "clip", "voice", "scene"];
let errors = 0;
const seen = new Set();
const clipFiles = new Set();
const fail = (id, msg) => {
  errors++;
  console.error(`  ✗ ${id}: ${msg}`);
};

for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const cat = file.replace(".json", "");
  const qs = JSON.parse(readFileSync(join(dir, file), "utf8"));
  const pos = [0, 0, 0, 0];
  let check = 0;
  for (const q of qs) {
    const id = q.id ?? "(no id)";
    if (seen.has(id)) fail(id, "duplicate id");
    seen.add(id);
    if (q.category !== cat) fail(id, `category ${q.category} in ${file}`);
    if (!id.startsWith(CATEGORIES[cat] + "-")) fail(id, "id prefix");
    if (!TYPES.includes(q.type)) fail(id, `bad type ${q.type}`);
    if (!Array.isArray(q.choices) || q.choices.length !== 4) fail(id, "needs 4 choices");
    else if (new Set(q.choices).size !== 4) fail(id, "duplicate choices");
    if (![0, 1, 2, 3].includes(q.answer)) fail(id, "answer must be 0-3");
    else pos[q.answer]++;
    if (!q.prompt) fail(id, "missing prompt");
    if (q.type === "voice" && !q.script) fail(id, "voice question needs script");
    if (q.type === "clip") {
      if (!/^[a-z0-9-]+\.mp3$/.test(q.audio ?? "")) fail(id, "clip needs audio like torn.mp3");
      if (!q.clip?.title || !q.clip?.artist) fail(id, "clip needs clip.title and clip.artist");
      const secs = q.clip?.seconds;
      if (secs !== undefined && !(secs >= 3 && secs <= 30)) fail(id, "clip.seconds should be 3-30");
      if (q.song !== q.audio?.replace(/\.mp3$/, "")) fail(id, "clip's song key must match its audio file");
      clipFiles.has(q.audio) ? fail(id, `audio ${q.audio} used twice`) : clipFiles.add(q.audio);
    }
    if (q.song !== undefined && !/^[a-z0-9-]+$/.test(q.song)) fail(id, "song key: lowercase-with-dashes");
    if (q.type === "scene") {
      for (const mode of ["nice", "naughty"]) {
        const lines = q.scene?.[mode];
        if (!Array.isArray(lines) || !lines.length) fail(id, `scene needs ${mode} lines`);
        else if (!lines.every(([who, text]) => ["santa", "elf"].includes(who) && text)) fail(id, `bad ${mode} line`);
      }
      if (!q.scene?.sfx) fail(id, "scene needs a sound-effect description");
    }
    if (q.confidence === "check") check++;
  }
  console.log(
    `${file}: ${qs.length} questions, ${check} marked check, answer positions ${pos.join("/")}`,
  );
}
if (errors) {
  console.error(`${errors} problem(s)`);
  process.exit(1);
}
console.log("All question banks OK");
