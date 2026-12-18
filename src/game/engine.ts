import { isKids, type Category, type Question, type QuestionType } from "../types";

export const ROUND_LENGTH = 15;
/** Santa's halfway check-in comes after this (0-based) question: after question 8 of 15. */
export const midwayIndex = (length: number) => Math.ceil(length / 2) - 1;
export const MIDWAY_INDEX = midwayIndex(ROUND_LENGTH);
/** Share of questions right for Santa's nice-list verdict (9 of 15). */
export const NICE_SHARE = 0.6;
export const QUESTION_MS = 15_000;
export const BASE_POINTS = 100;
export const MAX_SPEED_BONUS = 100;

export interface RoundConfig {
  length: number;
  questionMs: number;
  /** MC Jingles reads each answer choice aloud too (for kids who can't read yet). */
  readChoices: boolean;
  kids: boolean;
}

/** Grown-ups: 15 questions, 15 s. Kids: 10 questions, 25 s; the little ones hear the choices read. */
export function roundConfig(category: Category): RoundConfig {
  if (!isKids(category)) {
    return { length: ROUND_LENGTH, questionMs: QUESTION_MS, readChoices: false, kids: false };
  }
  return { length: 10, questionMs: 25_000, readChoices: category === "kidslittle", kids: true };
}

type Rng = () => number;

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Shuffle a question's choices so replays look different, keeping the answer index correct. */
export function shuffleChoices(q: Question, rng: Rng = Math.random): Question {
  const order = shuffle([0, 1, 2, 3].slice(0, q.choices.length), rng);
  return {
    ...q,
    choices: order.map((i) => q.choices[i]),
    answer: order.indexOf(q.answer),
    choiceOrder: order,
  };
}

/** Movie scenes run ~30 s, so a round gets at most this many. */
export const MAX_SCENES_PER_ROUND = 2;
/** "Name that tune" song clips: a few per round, so Music doesn't turn into all clips. */
export const MAX_CLIPS_PER_ROUND = 3;
const TYPE_CAPS: Partial<Record<QuestionType, number>> = {
  scene: MAX_SCENES_PER_ROUND,
  clip: MAX_CLIPS_PER_ROUND,
};

export type Difficulty = "easy" | "medium" | "hard" | "expert";
export type Mix = Record<Difficulty, number>;

/** A grown-up round: mostly easy and medium, a few hard, and one Blizzard (expert) to finish. */
export const GROWN_UP_MIX: Mix = { easy: 5, medium: 6, hard: 3, expert: 1 };

/** The Blizzard is worth triple and gets a longer clock. */
export const BLIZZARD_MULTIPLIER = 3;
export const BLIZZARD_MS = 20_000;
export const isBlizzard = (q: Question) => q.difficulty === "expert";

/**
 * Pick a round. Questions seen recently (by earlier players) are only used once the fresh ones run
 * out, so back-to-back players at a party mostly get different questions. With a mix, the round
 * takes that many of each difficulty (topping up from the rest if a level runs short), shuffles
 * them, and saves the Blizzard for last.
 */
export function pickRound(
  pool: readonly Question[],
  recentIds: readonly string[] = [],
  n = ROUND_LENGTH,
  rng: Rng = Math.random,
  mix?: Mix,
): Question[] {
  const recent = new Set(recentIds);
  const freshFirst = (list: readonly Question[]) => [
    ...shuffle(
      list.filter((q) => !recent.has(q.id)),
      rng,
    ),
    // Oldest-seen first among the recent ones, so the most recent are the last resort.
    ...recentIds.map((id) => list.find((q) => q.id === id)).filter((q): q is Question => !!q),
  ];
  const used = new Set<string>();
  const perType = new Map<QuestionType, number>();
  // A round never asks about the same song twice (e.g. a song clip and a lyric question).
  const songs = new Set<string>();
  const take = (list: readonly Question[], count: number): Question[] => {
    const out: Question[] = [];
    for (const q of freshFirst(list)) {
      if (out.length >= count) break;
      if (used.has(q.id)) continue;
      const cap = TYPE_CAPS[q.type];
      const ofType = perType.get(q.type) ?? 0;
      if (cap !== undefined && ofType >= cap) continue;
      if (q.song && songs.has(q.song)) continue;
      perType.set(q.type, ofType + 1);
      if (q.song) songs.add(q.song);
      used.add(q.id);
      out.push(q);
    }
    return out;
  };
  const level = (q: Question) => q.difficulty ?? "easy";

  if (!mix) return take(pool, n).map((q) => shuffleChoices(q, rng));

  const finale = take(
    pool.filter((q) => level(q) === "expert"),
    mix.expert,
  );
  const body: Question[] = [];
  for (const d of ["easy", "medium", "hard"] as const) {
    body.push(
      ...take(
        pool.filter((q) => level(q) === d),
        mix[d],
      ),
    );
  }
  body.push(
    ...take(
      pool.filter((q) => level(q) !== "expert"),
      n - finale.length - body.length,
    ),
  );
  return [...shuffle(body, rng), ...finale].slice(0, n).map((q) => shuffleChoices(q, rng));
}

/** 100 points for a correct answer plus up to 100 for speed. Wrong or timed out: 0. */
export function scoreAnswer(correct: boolean, msLeft: number, totalMs = QUESTION_MS): number {
  if (!correct) return 0;
  const frac = Math.min(1, Math.max(0, msLeft / totalMs));
  return BASE_POINTS + Math.round(MAX_SPEED_BONUS * frac);
}

/** The Snowball question counts double. */
export const SNOWBALL_MULTIPLIER = 2;
/** Best possible round: every answer instant, including the Snowball. */
export const MAX_ROUND_SCORE =
  (ROUND_LENGTH + SNOWBALL_MULTIPLIER - 1) * (BASE_POINTS + MAX_SPEED_BONUS);

/** Which question (0-based) is the Snowball: never the first two or the last. */
export function pickSnowball(length: number, rng: Rng = Math.random): number {
  if (length < 4) return -1;
  return 2 + Math.floor(rng() * (length - 3));
}

/** Ask an Elf: two wrong answers (displayed positions) to take away. */
export function fiftyFifty(answer: number, choices: number, rng: Rng = Math.random): number[] {
  const wrong = shuffle(
    Array.from({ length: choices }, (_, i) => i).filter((i) => i !== answer),
    rng,
  );
  return wrong.slice(0, Math.max(0, choices - 2)).sort();
}
