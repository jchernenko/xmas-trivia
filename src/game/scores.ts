import type { Category, ScoreEntry } from "../types";

/**
 * Everything persistent lives in the kiosk browser's localStorage. Every access is wrapped so a
 * blocked or full storage never breaks the game (scores just won't persist).
 */
const KEYS = {
  scores: "trivia95.scores",
  disabled: "trivia95.disabledQuestions",
  recent: "trivia95.recentQuestions",
  muted: "trivia95.muted",
  naughty: "trivia95.naughty",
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
    .filter((e) => category === "all" || e.category === category)
    .sort(byScore)
    .slice(0, n);
}

/** 1-based rank of an entry within its category board. */
export function rankOf(all: ScoreEntry[], entry: ScoreEntry, category: Category | "all"): number {
  const board = all.filter((e) => category === "all" || e.category === category).sort(byScore);
  return board.indexOf(entry) + 1;
}

export const loadDisabled = (s?: Storage) => read<string[]>(KEYS.disabled, [], s);
export const saveDisabled = (ids: string[], s?: Storage) => write(KEYS.disabled, ids, s);

export const loadRecent = (s?: Storage) => read<string[]>(KEYS.recent, [], s);
export function pushRecent(ids: string[], s?: Storage) {
  const next = [...loadRecent(s).filter((id) => !ids.includes(id)), ...ids].slice(-RECENT_LIMIT);
  write(KEYS.recent, next, s);
}

export const loadMuted = (s?: Storage) => read<boolean>(KEYS.muted, false, s);
export const saveMuted = (m: boolean, s?: Storage) => write(KEYS.muted, m, s);

export const loadNaughty = (s?: Storage) => read<boolean>(KEYS.naughty, false, s);
export const saveNaughty = (n: boolean, s?: Storage) => write(KEYS.naughty, n, s);
