import { describe, expect, it } from "vitest";
import { pickRound, QUESTION_MS, ROUND_LENGTH, scoreAnswer, shuffleChoices } from "./engine";
import type { Question } from "../types";

const q = (id: string): Question => ({
  id,
  category: "general",
  type: "mc",
  prompt: id,
  choices: ["a", "b", "c", "d"],
  answer: 2,
});
const pool = Array.from({ length: 60 }, (_, i) => q(`gen-${i}`));

describe("scoreAnswer", () => {
  it("gives 0 for wrong or timed-out answers", () => {
    expect(scoreAnswer(false, QUESTION_MS)).toBe(0);
  });
  it("gives 200 for an instant correct answer and 100 at the buzzer", () => {
    expect(scoreAnswer(true, QUESTION_MS)).toBe(200);
    expect(scoreAnswer(true, 0)).toBe(100);
    expect(scoreAnswer(true, QUESTION_MS / 2)).toBe(150);
  });
  it("clamps out-of-range time", () => {
    expect(scoreAnswer(true, -50)).toBe(100);
    expect(scoreAnswer(true, QUESTION_MS * 2)).toBe(200);
  });
});

describe("shuffleChoices", () => {
  it("keeps the correct answer pointing at the same text", () => {
    for (let i = 0; i < 50; i++) {
      const s = shuffleChoices(q("x"));
      expect(s.choices[s.answer]).toBe("c");
      expect([...s.choices].sort()).toEqual(["a", "b", "c", "d"]);
    }
  });
});

describe("pickRound", () => {
  it("returns a full round of unique questions", () => {
    const r = pickRound(pool);
    expect(r).toHaveLength(ROUND_LENGTH);
    expect(new Set(r.map((x) => x.id)).size).toBe(ROUND_LENGTH);
  });
  it("avoids recently played questions while fresh ones remain", () => {
    const recent = pool.slice(0, 40).map((x) => x.id);
    const r = pickRound(pool, recent);
    expect(r.every((x) => !recent.includes(x.id))).toBe(true);
  });
  it("falls back to the oldest recent questions when the pool runs low", () => {
    const recent = pool.slice(0, 50).map((x) => x.id);
    const ids = pickRound(pool, recent).map((x) => x.id);
    expect(ids.filter((id) => recent.includes(id)).sort()).toEqual(
      ["gen-0", "gen-1", "gen-2", "gen-3", "gen-4"].sort(),
    );
  });
  it("returns fewer than 10 when the pool is small", () => {
    expect(pickRound(pool.slice(0, 4))).toHaveLength(4);
  });
});
