// Live name lines: when a player saves their name, record a few lines that say it ("Dave just
// took number one!") with ElevenLabs, cache them under data/voices/, and serve them to the game.
// Needs internet and ELEVENLABS_API_KEY (provided by `infisical run`). Without either, nothing is
// recorded and the game keeps using its generic lines. The game never waits on this.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isFamilyFriendly, isValidName, speakableName } from "../shared/names.js";

const TIMEOUT_MS = 15_000;
const MODEL = "eleven_multilingual_v2";
const SETTINGS = {
  santa: { stability: 0.35, similarity_boost: 0.8, style: 0.6 },
  elf: { stability: 0.3, similarity_boost: 0.8, style: 0.7 },
};

/**
 * What gets recorded for a name. Grown-ups and kids get different sets; Naughty players get
 * Santa's naughty champion line. {name} is filled in with the name as Santa would say it.
 */
export const TEMPLATES = {
  callout: { speaker: "santa", text: "{name}! Ho ho ho! Congratulations!" },
  "champion-nice": {
    speaker: "santa",
    text: "Ho ho ho! STOP EVERYTHING! {name} just took number one!",
  },
  "champion-naughty": {
    speaker: "santa",
    text: "Ho ho HOLY CRAP! {name} just took number one! Somebody pour {name} a drink!",
  },
  "champion-kids": {
    speaker: "santa",
    text: "Ho ho ho! WOW! {name} is the new champion! What a superstar!",
  },
  "kids-praise": { speaker: "santa", text: "Amazing job, {name}! Santa is so proud of you!" },
  "heckle-1": {
    speaker: "elf",
    text: "Hey everybody! {name} is the champ to beat! Who's brave enough to try?",
  },
  "heckle-2": {
    speaker: "elf",
    text: "Psst! Somebody tell {name} their score is looking very beatable from here!",
  },
};

/** Which lines a player needs: kids get praise, grown-ups get heckles; champion line by mode. */
export function kindsFor({ kids, naughty }) {
  if (kids) return ["callout", "champion-kids", "kids-praise"];
  return ["callout", naughty ? "champion-naughty" : "champion-nice", "heckle-1", "heckle-2"];
}

/** Folder-safe version of a valid name: "MARY JO" -> "MARY_JO". */
export const slug = (name) => name.replace(/[^A-Z]/g, "_");

export function createVoice({
  dataDir,
  apiKey,
  voices,
  fetchImpl = globalThis.fetch,
  timeoutMs = TIMEOUT_MS,
  log = () => {},
}) {
  const root = join(dataDir, "voices");
  mkdirSync(root, { recursive: true });
  const enabled = Boolean(apiKey && voices?.santa && voices?.elf);
  let queue = Promise.resolve();

  async function record(name, kind) {
    const t = TEMPLATES[kind];
    const dir = join(root, slug(name));
    const file = join(dir, `${kind}.mp3`);
    if (existsSync(file)) return;
    const text = t.text.replaceAll("{name}", speakableName(name));
    try {
      const res = await fetchImpl(
        `https://api.elevenlabs.io/v1/text-to-speech/${voices[t.speaker]}?output_format=mp3_44100_128`,
        {
          method: "POST",
          headers: { "xi-api-key": apiKey, "content-type": "application/json" },
          body: JSON.stringify({ text, model_id: MODEL, voice_settings: SETTINGS[t.speaker] }),
          signal: AbortSignal.timeout(timeoutMs),
        },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      mkdirSync(dir, { recursive: true });
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      writeFileSync(join(dir, `${kind}.txt`), text);
      log(`voice: recorded ${kind} for ${name}`);
    } catch (e) {
      // Fallback: no file, so the game uses its generic line for this one.
      log(`voice: couldn't record ${kind} for ${name} (${e.message}); using the generic line`);
    }
  }

  return {
    enabled,
    /** Queue recordings for a name (one at a time, in the background). Returns false if refused. */
    request(name, mode) {
      if (!enabled || !isValidName(name) || !isFamilyFriendly(name)) return false;
      for (const kind of kindsFor(mode)) queue = queue.then(() => record(name, kind));
      return true;
    },
    /** Lines recorded so far for a name: { kind: { speaker, text, url } }. */
    list(name) {
      if (!isValidName(name)) return {};
      const dir = join(root, slug(name));
      if (!existsSync(dir)) return {};
      const out = {};
      for (const f of readdirSync(dir).filter((x) => x.endsWith(".mp3"))) {
        const kind = f.replace(".mp3", "");
        if (!TEMPLATES[kind]) continue;
        const txt = join(dir, `${kind}.txt`);
        out[kind] = {
          speaker: TEMPLATES[kind].speaker,
          text: existsSync(txt) ? readFileSync(txt, "utf8") : "",
          url: `/voice/${slug(name)}/${f}`,
        };
      }
      return out;
    },
    /** Absolute path of a recorded file, only if it really is one of ours. */
    file(dirName, fileName) {
      if (!/^[A-Z_]{1,10}$/.test(dirName) || !/^[a-z0-9-]{1,30}\.mp3$/.test(fileName)) return null;
      const p = join(root, dirName, fileName);
      return existsSync(p) ? p : null;
    },
    forget(name) {
      if (isValidName(name)) rmSync(join(root, slug(name)), { recursive: true, force: true });
    },
    /** Wait for queued recordings (tests). */
    idle: () => queue,
  };
}
