import { isKids, type Category, type ScoreEntry } from "../types";

/**
 * Everything persistent lives in the kiosk browser's localStorage. Every access is wrapped so a
 * blocked or full storage never breaks the game (scores just won't persist).
 */
const KEYS = {
  scores: "trivia95.scores",
  disabled: "trivia95.disabledQuestions",
  recent: "trivia95.recentQuestions",
  muted: "trivia95.muted",
  volume: "trivia95.volume",
  music: "trivia95.music",
  heckles: "trivia95.heckles",
};

const RECENT_LIMIT = 60;

function read<T>(
  key: string,
  fallback: T,
  storage: Storage | undefined = globalThis.localStorage,
): T {
  try {
    const raw = storage?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(
  key: string,
  value: unknown,
  storage: Storage | undefined = globalThis.localStorage,
) {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch {
    // ignore: storage unavailable
  }
}

export const loadScores = (s?: Storage) => read<ScoreEntry[]>(KEYS.scores, [], s);
export const saveScores = (all: ScoreEntry[], s?: Storage) => write(KEYS.scores, all, s);
export function addScore(entry: ScoreEntry, s?: Storage): ScoreEntry[] {
  const all = [...loadScores(s), entry];
  saveScores(all, s);
  return all;
}
export const resetScores = (s?: Storage) => saveScores([], s);

const byScore = (a: ScoreEntry, b: ScoreEntry) => b.score - a.score || a.at - b.at;

export function topScores(all: ScoreEntry[], category: Category | "all", n = 10): ScoreEntry[] {
  return all
    .filter((e) => (category === "all" ? !isKids(e.category) : e.category === category))
    .sort(byScore)
    .slice(0, n);
}

/** 1-based rank of an entry within its category board. */
export function rankOf(all: ScoreEntry[], entry: ScoreEntry, category: Category | "all"): number {
  const board = all
    .filter((e) => (category === "all" ? !isKids(e.category) : e.category === category))
    .sort(byScore);
  return board.indexOf(entry) + 1;
}

export const loadDisabled = (s?: Storage) => read<string[]>(KEYS.disabled, [], s);
export const saveDisabled = (ids: string[], s?: Storage) => write(KEYS.disabled, ids, s);

export const loadRecent = (s?: Storage) => read<string[]>(KEYS.recent, [], s);
export function pushRecent(ids: string[], s?: Storage): string[] {
  const next = [...loadRecent(s).filter((id) => !ids.includes(id)), ...ids].slice(-RECENT_LIMIT);
  write(KEYS.recent, next, s);
  return next;
}

export const loadMuted = (s?: Storage) => read<boolean>(KEYS.muted, false, s);
export const saveMuted = (m: boolean, s?: Storage) => write(KEYS.muted, m, s);

const scoreKey = (e: ScoreEntry) => `${e.at}|${e.initials}|${e.category}|${e.score}`;

/** Union of two score lists (server + browser), without duplicates. */
export function mergeScores(a: ScoreEntry[], b: ScoreEntry[]): ScoreEntry[] {
  const seen = new Map<string, ScoreEntry>();
  for (const e of [...a, ...b]) seen.set(scoreKey(e), e);
  return [...seen.values()].sort((x, y) => x.at - y.at);
}

/** Entries in `local` the server doesn't have yet (saved while it was unreachable). */
export function missingFrom(server: ScoreEntry[], local: ScoreEntry[]): ScoreEntry[] {
  const have = new Set(server.map(scoreKey));
  return local.filter((e) => !have.has(scoreKey(e)));
}

export const saveRecent = (ids: string[], s?: Storage) => write(KEYS.recent, ids, s);

/** The entry is now #1 on its board and knocked someone else off the top. */
export function isNewChampion(all: ScoreEntry[], entry: ScoreEntry): boolean {
  const board = all.filter((e) => e.category === entry.category);
  return board.length > 1 && rankOf(all, entry, entry.category) === 1;
}

export const loadHeckles = (s?: Storage) => read<boolean>(KEYS.heckles, true, s);
export const saveHeckles = (on: boolean, s?: Storage) => write(KEYS.heckles, on, s);

/** Take one score off every board (admin panel). */
export function removeScore(entry: ScoreEntry, s?: Storage): ScoreEntry[] {
  const all = loadScores(s).filter((e) => scoreKey(e) !== scoreKey(entry));
  saveScores(all, s);
  return all;
}

export const loadVolume = (s?: Storage) => read<number>(KEYS.volume, 0.8, s);
export const saveVolume = (v: number, s?: Storage) => write(KEYS.volume, v, s);
export const loadMusicOn = (s?: Storage) => read<boolean>(KEYS.music, true, s);
export const saveMusicOn = (on: boolean, s?: Storage) => write(KEYS.music, on, s);
