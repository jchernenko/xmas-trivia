/**
 * Pre-generated audio bundled with the app (works offline). Any file can be missing; callers get
 * `undefined` and carry on silently (Santa/elf lines still show as subtitles).
 *   host/<speaker>-<kind>-<n>.mp3  Santa / elf lines from src/data/lines.json, e.g. host/elf-correct-1.mp3
 *   host/naughty-<speaker>-<kind>-<n>.mp3  the same from lines-naughty.json (adults-only mode)
 *   host/quip-<questionId>-<nice|naughty>.mp3  a question-specific quip (src/data/quips.json)
 *   host/kids-<speaker>-<kind>-<n>.mp3  the same from lines-kids.json (Kids' Corner)
 *   prompt/<questionId>.mp3        the elf reading a question
 *   choice/<questionId>-<n>.mp3    the elf reading answer choice n (original order), Little Elves only
 *   voice/<questionId>.mp3         comic voice reading a "voice" question's script
 *   clips/<file>.mp3               song intros for clip questions
 *   sfx/<name>.mp3                 celebration sounds (champion, reveal, grand, coal, kids)
 *   scene/<questionId>-<nice|naughty>.mp3  a North Pole Players movie scene (voices + sound bed, mixed)
 */
import lines from "../data/lines.json";
import naughtyLines from "../data/lines-naughty.json";
import kidLines from "../data/lines-kids.json";
import quips from "../data/quips.json";
import ceremony from "../data/ceremony.json";

const files = import.meta.glob<string>("../assets/audio/**/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});

const byPath = new Map(
  Object.entries(files).map(([path, url]) => [path.replace("../assets/audio/", ""), url]),
);

export type Speaker = "santa" | "elf";

/**
 * Playback speed per speaker. Santa's voice is slow, so he's played faster; the browser keeps
 * his pitch, so he still sounds like Santa. Change the number here to taste (1 = as recorded).
 */
export const SPEAKER_RATE: Record<Speaker, number> = { santa: 1.2, elf: 1 };

/** Remembers who speaks each recording, so playUrl() can use the right speed. */
const rateFor = new Map<string, number>();
export function withSpeaker<T extends { speaker: Speaker; url?: string }>(line: T): T {
  if (line.url) rateFor.set(line.url, SPEAKER_RATE[line.speaker]);
  return line;
}
export type SantaKind = keyof typeof lines.santa;
export type ElfKind = keyof typeof lines.elf;

export interface Line {
  speaker: Speaker;
  text: string;
  url?: string;
}

export function pickLine(speaker: "santa", kind: SantaKind): Line;
export function pickLine(speaker: "elf", kind: ElfKind): Line;
export function pickLine(speaker: Speaker, kind: string): Line {
  // Kids' Corner beats everything; then Naughty; then the clean set. A set missing a kind falls back.
  const set = kids ? kidLines : naughty ? naughtyLines : null;
  const special = set ? (set[speaker] as Record<string, string[]>)[kind] : undefined;
  const texts = special?.length ? special : (lines[speaker] as Record<string, string[]>)[kind];
  const prefix = special?.length ? (kids ? "kids-" : "naughty-") : "";
  const i = Math.floor(Math.random() * texts.length);
  return withSpeaker({
    speaker,
    text: texts[i],
    url: byPath.get(`host/${prefix}${speaker}-${kind}-${i + 1}.mp3`),
  });
}

/** Adults-only host lines (Naughty mode on the category screen). */
let naughty = false;
export const setNaughty = (n: boolean) => {
  naughty = n;
};

/** Kids' Corner: gentle, encouraging lines and no quips. */
let kids = false;
export const setKids = (k: boolean) => {
  kids = k;
};

/** A joke written for this specific question, in the current Nice/Naughty mode, if it has one. */
export function quipFor(questionId: string): Line | undefined {
  const q = (quips as Record<string, { speaker: Speaker; nice: string; naughty: string }>)[
    questionId
  ];
  if (!q || kids) return undefined;
  const mode = naughty ? "naughty" : "nice";
  return withSpeaker({
    speaker: q.speaker,
    text: q[mode],
    url: byPath.get(`host/quip-${questionId}-${mode}.mp3`),
  });
}

/** A line from the awards ceremony script (src/data/ceremony.json). */
export function ceremonyLine(mode: "nice" | "naughty", key: string): Line | undefined {
  const text = (ceremony[mode] as Record<string, string>)[key];
  if (!text) return undefined;
  return withSpeaker({
    speaker: "santa" as Speaker,
    text,
    url: byPath.get(`host/ceremony-${mode}-${key}.mp3`),
  });
}

export const promptUrl = (questionId: string) => byPath.get(`prompt/${questionId}.mp3`);
export const choiceUrl = (questionId: string, originalIndex: number) =>
  byPath.get(`choice/${questionId}-${originalIndex + 1}.mp3`);
/** The scene recording for the current mode; Naughty falls back to Nice if it wasn't recorded. */
export const sceneUrl = (questionId: string) =>
  (naughty && !kids ? byPath.get(`scene/${questionId}-naughty.mp3`) : undefined) ??
  byPath.get(`scene/${questionId}-nice.mp3`);
export const hasScene = (questionId: string) => byPath.has(`scene/${questionId}-nice.mp3`);
export const voiceUrl = (questionId: string) => byPath.get(`voice/${questionId}.mp3`);
export const clipUrl = (file: string) => byPath.get(`clips/${file}`);
export const hasClip = (file: string) => byPath.has(`clips/${file}`);

/** Master volume, 0–1, from the taskbar volume control. Applies to every sound in the game. */
let volume = 1;
export const setVolume = (v: number) => {
  volume = Math.min(1, Math.max(0, v));
  if (current) current.volume = volume;
  for (const fn of volumeListeners) fn(volume);
};
export const getVolume = () => volume;
const volumeListeners = new Set<(v: number) => void>();
/** Get told when the master volume changes (the music player uses this). */
export function onVolume(fn: (v: number) => void) {
  volumeListeners.add(fn);
  return () => volumeListeners.delete(fn);
}

let muted = false;
export const setMuted = (m: boolean) => {
  muted = m;
  if (m) stopSpeech();
};
export const isMuted = () => muted;

// One shared element for anything spoken or played, so lines never talk over each other.
let current: HTMLAudioElement | null = null;

export function stopSpeech() {
  if (current) {
    current.onended = null;
    current.onerror = null;
    current.ontimeupdate = null;
    current.pause();
    current = null;
  }
}

/**
 * Play a file; `done` fires once when it ends or fails. With no file (or muted) it waits
 * `silentMs` instead, so a subtitle-only line still stays up long enough to read.
 */
/** Play only part of a file: from `start` seconds, for `length` seconds, with a short fade out. */
export interface Segment {
  start: number;
  length: number;
}
const FADE_S = 0.6;

export function playUrl(
  url: string | undefined,
  done?: () => void,
  silentMs = 0,
  segment?: Segment,
) {
  stopSpeech();
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    done?.();
  };
  if (!url || muted) {
    if (silentMs > 0) {
      const el = { onended: null, onerror: null, pause: () => window.clearTimeout(t) };
      const t = window.setTimeout(finish, silentMs);
      current = el as unknown as HTMLAudioElement;
    } else finish();
    return;
  }
  const el = new Audio(url);
  el.playbackRate = rateFor.get(url) ?? 1;
  el.volume = volume;
  el.preservesPitch = true;
  current = el;
  el.onended = finish;
  el.onerror = finish;
  if (segment) {
    // A song clip: jump to the good part, then fade out and stop after a few seconds.
    const end = segment.start + segment.length;
    el.currentTime = segment.start;
    el.ontimeupdate = () => {
      const left = end - el.currentTime;
      if (left <= 0) {
        el.ontimeupdate = null;
        el.pause();
        finish();
      } else if (left < FADE_S) el.volume = volume * (left / FADE_S);
    };
  }
  el.play().catch(finish);
}

/** Reading time for a subtitle-only line. */
export const readingMs = (text: string) => Math.min(6000, 1500 + text.length * 45);

export type Effect = "champion" | "reveal" | "grand" | "coal" | "kids";
/** Effects are mixed louder than speech, so they play underneath Santa at this volume. */
const EFFECT_VOLUME = 0.45;

/** Play a celebration sound on its own channel, so it doesn't cut off whoever is talking. */
export function playEffect(name: Effect) {
  const url = byPath.get(`sfx/${name}.mp3`);
  if (!url || muted) return;
  const el = new Audio(url);
  el.volume = EFFECT_VOLUME * volume;
  el.play().catch(() => {});
}
