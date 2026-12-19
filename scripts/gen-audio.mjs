// Build-time audio generation with ElevenLabs. Never runs on the kiosk.
//   infisical run --env=dev -- node scripts/gen-audio.mjs voices     list voices on the account
//   ... audition [outDir]   one sample line per voice in audio-config.json "auditionVoices"
//   ... host                Santa + elf lines (src/data/lines.json + lines-naughty.json) -> src/assets/audio/host/<speaker>-<kind>-<n>.mp3
//   ... scenes              North Pole Players movie scenes (needs ffmpeg) -> scene/<id>-<nice|naughty>.mp3
//   ... quips               question-specific jokes (src/data/quips.json) -> host/quip-<id>-<nice|naughty>.mp3
//   ... questions           elf reads each prompt -> src/assets/audio/prompt/<id>.mp3
//                           comic voices read "voice" scripts -> src/assets/audio/voice/<id>.mp3
// Existing files are skipped, so re-running only pays for what's new. Delete a file to redo it.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const config = JSON.parse(readFileSync(join(root, "scripts/audio-config.json"), "utf8"));
const API = "https://api.elevenlabs.io/v1";
const KEY = process.env.ELEVENLABS_API_KEY;
const TIMEOUT_MS = 30_000;

if (!KEY) {
  console.error("ELEVENLABS_API_KEY is not set (run via: infisical run --env=dev -- ...)");
  process.exit(1);
}

async function api(path, init = {}) {
  const res = await fetch(API + path, {
    ...init,
    headers: { "xi-api-key": KEY, "content-type": "application/json", ...init.headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text().catch(() => "")}`.slice(0, 300));
  return res;
}

// Voice settings per comic style: lower stability = more expressive.
const STYLE_SETTINGS = {
  host: { stability: 0.35, similarity_boost: 0.8, style: 0.6 },
  santa: { stability: 0.35, similarity_boost: 0.8, style: 0.6 },
  elf: { stability: 0.3, similarity_boost: 0.8, style: 0.7 },
  // Santa's singing voice: loose and expressive so it actually carries a tune.
  singer: { stability: 0.3, similarity_boost: 0.8, style: 0.8 },
  reader: { stability: 0.5, similarity_boost: 0.8, style: 0.4 },
  deadpan: { stability: 0.9, similarity_boost: 0.8, style: 0 },
  butler: { stability: 0.75, similarity_boost: 0.8, style: 0.2 },
  dramatic: { stability: 0.25, similarity_boost: 0.8, style: 0.9 },
  trailer: { stability: 0.4, similarity_boost: 0.8, style: 0.8 },
};

async function tts(voiceId, text, outFile, settings = STYLE_SETTINGS.host) {
  if (existsSync(outFile)) return console.log(`  skip  ${outFile.replace(root, "")}`);
  try {
    const res = await api(`/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
      method: "POST",
      body: JSON.stringify({ text, model_id: config.model, voice_settings: settings }),
    });
    writeFileSync(outFile, Buffer.from(await res.arrayBuffer()));
    console.log(`  ok    ${outFile.replace(root, "")}`);
  } catch (e) {
    // Fallback: no file. The game copes (host stays quiet, voice questions show text).
    console.error(`  FAIL  ${outFile.replace(root, "")}: ${e.message}`);
  }
}

const need = (v, name) => {
  if (!v) {
    console.error(`Set "${name}" in scripts/audio-config.json first.`);
    process.exit(1);
  }
  return v;
};

const [cmd, arg] = process.argv.slice(2);

if (cmd === "voices") {
  const { voices } = await (await api("/voices")).json();
  for (const v of voices) {
    const l = v.labels ?? {};
    console.log(
      `${v.voice_id}  ${v.name.padEnd(28)} ${[l.gender, l.age, l.accent, l.description ?? l.descriptive, l.use_case].filter(Boolean).join(", ")}`,
    );
  }
} else if (cmd === "audition") {
  const out = arg ?? join(root, "audition");
  mkdirSync(out, { recursive: true });
  const line =
    "Booyah! All that and a bag of chips. Fifteen questions, fifteen seconds each. Let's get jiggy with it.";
  for (const v of config.auditionVoices) {
    await tts(
      v.id,
      line,
      join(out, `${v.name.replace(/\W+/g, "-")}.mp3`),
      STYLE_SETTINGS[v.style ?? "host"],
    );
  }
} else if (cmd === "host") {
  const dir = join(root, "src/assets/audio/host");
  mkdirSync(dir, { recursive: true });
  const sets = [
    ["src/data/lines.json", ""],
    ["src/data/lines-naughty.json", "naughty-"],
    ["src/data/lines-kids.json", "kids-"],
  ];
  for (const [file, prefix] of sets) {
    const lines = JSON.parse(readFileSync(join(root, file), "utf8"));
    for (const [speaker, kinds] of Object.entries(lines)) {
      const voice = config.voices[speaker];
      if (!voice) {
        console.log(`  (no voice set for "${speaker}" in audio-config.json, skipping)`);
        continue;
      }
      for (const [kind, texts] of Object.entries(kinds)) {
        for (const [i, text] of texts.entries())
          await tts(
            voice,
            text,
            join(dir, `${prefix}${speaker}-${kind}-${i + 1}.mp3`),
            STYLE_SETTINGS[speaker],
          );
      }
    }
  }
} else if (cmd === "ceremony") {
  const cer = JSON.parse(readFileSync(join(root, "src/data/ceremony.json"), "utf8"));
  const dir = join(root, "src/assets/audio/host");
  mkdirSync(dir, { recursive: true });
  const voice = need(config.voices.santa, "voices.santa");
  for (const [mode, lines] of Object.entries(cer)) {
    for (const [key, text] of Object.entries(lines))
      await tts(voice, text, join(dir, `ceremony-${mode}-${key}.mp3`), STYLE_SETTINGS.santa);
  }
} else if (cmd === "scenes") {
  // Each scene: record every line (cached), make a sound bed, then mix with ffmpeg into one file.
  // Needs ffmpeg installed. Santa is sped up to match the game (SPEAKER_RATE in src/audio/media.ts).
  const SANTA_RATE = 1.2;
  const cache = join(root, "audition/scene-cache");
  const dir = join(root, "src/assets/audio/scene");
  mkdirSync(cache, { recursive: true });
  mkdirSync(dir, { recursive: true });
  const qdir = join(root, "src/data/questions");
  for (const f of readdirSync(qdir).filter((x) => x.endsWith(".json"))) {
    for (const q of JSON.parse(readFileSync(join(qdir, f), "utf8"))) {
      if (q.type !== "scene") continue;
      const bed = join(cache, `${q.id}-bed.mp3`);
      if (!existsSync(bed)) {
        try {
          const res = await api("/sound-generation", {
            method: "POST",
            body: JSON.stringify({ text: q.scene.sfx, duration_seconds: 22 }),
          });
          writeFileSync(bed, Buffer.from(await res.arrayBuffer()));
          console.log(`  ok    sound bed ${q.id}`);
        } catch (e) {
          console.error(`  FAIL  sound bed ${q.id}: ${e.message}`);
        }
      }
      for (const mode of ["nice", "naughty"]) {
        const out = join(dir, `${q.id}-${mode}.mp3`);
        if (existsSync(out)) {
          console.log(`  skip  ${out.replace(root, "")}`);
          continue;
        }
        const parts = [];
        for (const [i, [who, text]] of q.scene[mode].entries()) {
          const file = join(cache, `${q.id}-${mode}-${i}-${who}.mp3`);
          await tts(need(config.voices[who], `voices.${who}`), text, file, STYLE_SETTINGS[who]);
          if (!existsSync(file)) break;
          parts.push([file, who]);
        }
        if (parts.length !== q.scene[mode].length) {
          console.error(`  FAIL  ${q.id} ${mode}: a line didn't record; scene skipped`);
          continue;
        }
        const args = ["-loglevel", "error", "-y"];
        for (const [file] of parts) args.push("-i", file);
        const hasBed = existsSync(bed);
        if (hasBed) args.push("-stream_loop", "-1", "-i", bed);
        let graph = "";
        parts.forEach(([, who], i) => {
          graph += `[${i}:a]${who === "santa" ? `atempo=${SANTA_RATE},` : ""}aresample=44100,apad=pad_dur=0.35[l${i}];`;
        });
        graph +=
          parts.map((_, i) => `[l${i}]`).join("") +
          `concat=n=${parts.length}:v=0:a=1,adelay=900|900,apad=pad_dur=1[v]`;
        if (hasBed) {
          graph += `;[${parts.length}:a]volume=0.22,afade=t=in:d=1[bed];[v][bed]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,loudnorm=I=-16:TP=-1.5[m]`;
        } else graph += `;[v]loudnorm=I=-16:TP=-1.5[m]`;
        args.push("-filter_complex", graph, "-map", "[m]", "-ar", "44100", "-b:a", "128k", out);
        try {
          execFileSync("ffmpeg", args, { stdio: "inherit" });
          console.log(`  ok    ${out.replace(root, "")}`);
        } catch (e) {
          console.error(`  FAIL  mixing ${q.id} ${mode}: ${e.message}`);
        }
      }
    }
  }
} else if (cmd === "quips") {
  const quips = JSON.parse(readFileSync(join(root, "src/data/quips.json"), "utf8"));
  const dir = join(root, "src/assets/audio/host");
  mkdirSync(dir, { recursive: true });
  for (const [id, q] of Object.entries(quips)) {
    const voice = need(config.voices[q.speaker], `voices.${q.speaker}`);
    for (const mode of ["nice", "naughty"]) {
      if (q[mode])
        await tts(voice, q[mode], join(dir, `quip-${id}-${mode}.mp3`), STYLE_SETTINGS[q.speaker]);
    }
  }
} else if (cmd === "questions") {
  const qdir = join(root, "src/data/questions");
  const promptDir = join(root, "src/assets/audio/prompt");
  const voiceDir = join(root, "src/assets/audio/voice");
  const choiceDir = join(root, "src/assets/audio/choice");
  mkdirSync(promptDir, { recursive: true });
  mkdirSync(voiceDir, { recursive: true });
  for (const f of readdirSync(qdir).filter((x) => x.endsWith(".json"))) {
    for (const q of JSON.parse(readFileSync(join(qdir, f), "utf8"))) {
      if (q.type === "voice") {
        // Santa describes every song himself; the question's style (dramatic, deadpan, ...)
        // only changes how he delivers it.
        const voice = need(config.voices.santa, "voices.santa");
        await tts(voice, q.script, join(voiceDir, `${q.id}.mp3`), STYLE_SETTINGS[q.voiceStyle]);
      } else {
        const voice = need(config.voices.elf, "voices.elf");
        await tts(voice, q.prompt, join(promptDir, `${q.id}.mp3`), STYLE_SETTINGS.reader);
        // Kids' Corner (both age groups): each answer choice is read aloud too (emoji stripped).
        if (q.category === "kidslittle" || q.category === "kidsbig") {
          mkdirSync(choiceDir, { recursive: true });
          for (const [i, c] of q.choices.entries()) {
            // Little Elves answers are "emoji word(s)": drop the whole first token, so a number
            // emoji like "2️⃣ Two" isn't read as "2 Two". Big Elves answers have no emoji.
            const text = (
              q.category === "kidslittle"
                ? c.replace(/^\S+\s+/, "")
                : c.replace(/^[^\p{L}\p{N}]+/u, "")
            ).trim();
            await tts(voice, text, join(choiceDir, `${q.id}-${i + 1}.mp3`), STYLE_SETTINGS.reader);
          }
        }
      }
    }
  }
} else {
  console.log(
    "Usage: node scripts/gen-audio.mjs voices | audition [dir] | host | quips | ceremony | scenes | questions",
  );
}
