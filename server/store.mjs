// Scores, disabled questions and the "recently shown" list, kept in one JSON file on disk.
// Writes are atomic (temp file + rename) and the previous version is kept as a .bak.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
  copyFileSync,
} from "node:fs";
import { join } from "node:path";

export const CATEGORIES = [
  "general",
  "music",
  "tvmovies",
  "christmas",
  "mixtape",
  "kidslittle",
  "kidsbig",
];
const MAX_SCORES = 5000;
const MAX_IDS = 1000;

const empty = () => ({ scores: [], disabled: [], recent: [] });

/** A score entry from the game, checked field by field. Returns null if anything is off. */
export function validEntry(e) {
  if (!e || typeof e !== "object") return null;
  const { initials, category, score, correct, at } = e;
  // "initials" holds the player's name (the field kept its original name so old scores still load).
  if (typeof initials !== "string" || !/^[A-Z](?:[A-Z '-]{0,8}[A-Z])?$/.test(initials)) return null;
  if (!CATEGORIES.includes(category)) return null;
  // Max: 15 questions at 200 points, with a double-points Snowball and a triple-points Blizzard.
  if (!Number.isInteger(score) || score < 0 || score > 3600) return null;
  if (!Number.isInteger(correct) || correct < 0 || correct > 15) return null;
  if (!Number.isInteger(at) || at < 1_600_000_000_000 || at > 4_000_000_000_000) return null;
  return { initials, category, score, correct, at };
}

/** A list of question ids (short, safe strings). Returns null if it isn't one. */
export function validIds(ids) {
  if (!Array.isArray(ids) || ids.length > MAX_IDS) return null;
  if (!ids.every((id) => typeof id === "string" && /^[a-z]{1,6}-\d{1,4}$/.test(id))) return null;
  return ids;
}

const key = (e) => `${e.at}|${e.initials}|${e.category}|${e.score}`;

export function createStore(dir) {
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "state.json");
  let state = empty();

  const load = (path) => {
    const s = JSON.parse(readFileSync(path, "utf8"));
    return {
      scores: (Array.isArray(s.scores) ? s.scores : []).map(validEntry).filter(Boolean),
      disabled: validIds(s.disabled) ?? [],
      recent: validIds(s.recent) ?? [],
    };
  };
  try {
    if (existsSync(file)) state = load(file);
  } catch {
    // Corrupt main file: fall back to the backup rather than starting empty.
    try {
      if (existsSync(file + ".bak")) state = load(file + ".bak");
    } catch {
      state = empty();
    }
  }

  const save = () => {
    if (existsSync(file)) copyFileSync(file, file + ".bak");
    const tmp = file + ".tmp";
    writeFileSync(tmp, JSON.stringify(state, null, 1));
    renameSync(tmp, file);
  };

  return {
    get: () => state,
    addScore(entry) {
      if (!state.scores.some((s) => key(s) === key(entry))) {
        state.scores = [...state.scores, entry].slice(-MAX_SCORES);
        save();
      }
      return state.scores;
    },
    removeScore(entry) {
      state.scores = state.scores.filter((s) => key(s) !== key(entry));
      save();
      return state.scores;
    },
    resetScores() {
      // Keep a dated copy of whatever is being wiped, just in case.
      if (state.scores.length) {
        writeFileSync(join(dir, `scores-reset-${Date.now()}.json`), JSON.stringify(state.scores));
      }
      state.scores = [];
      save();
    },
    setDisabled(ids) {
      state.disabled = ids;
      save();
    },
    setRecent(ids) {
      state.recent = ids.slice(-MAX_IDS);
      save();
    },
  };
}
