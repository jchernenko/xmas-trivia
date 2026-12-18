import { describe, expect, it } from "vitest";
import {
  pickRound,
  QUESTION_MS,
  ROUND_LENGTH,
  roundConfig,
  scoreAnswer,
  shuffleChoices,
} from "./engine";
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

describe("roundConfig", () => {
  it("grown-ups get 15 questions at 15 seconds", () => {
    expect(roundConfig("music")).toEqual({
      length: 15,
      questionMs: 15_000,
      readChoices: false,
      kids: false,
    });
  });
  it("kids get 10 questions with more time; only Little Elves hear the choices", () => {
    expect(roundConfig("kidslittle")).toMatchObject({
      length: 10,
      questionMs: 25_000,
      readChoices: true,
      kids: true,
    });
    expect(roundConfig("kidsbig")).toMatchObject({ length: 10, readChoices: false, kids: true });
  });
  it("shuffled choices remember their original order", () => {
    const s = shuffleChoices(q("x"));
    expect(s.choiceOrder?.map((i) => ["a", "b", "c", "d"][i])).toEqual(s.choices);
  });
});

describe("Snowball and Ask an Elf", () => {
  it("the Snowball is never one of the first two questions or the last", async () => {
    const { pickSnowball } = await import("./engine");
    for (let i = 0; i < 200; i++) {
      const s = pickSnowball(15);
      expect(s).toBeGreaterThanOrEqual(2);
      expect(s).toBeLessThanOrEqual(13);
    }
    expect(pickSnowball(15, () => 0)).toBe(2);
    expect(pickSnowball(15, () => 0.9999)).toBe(13);
    expect(pickSnowball(10, () => 0.9999)).toBe(8);
  });
  it("50/50 removes exactly two wrong answers and never the right one", async () => {
    const { fiftyFifty } = await import("./engine");
    for (let a = 0; a < 4; a++) {
      for (let i = 0; i < 50; i++) {
        const gone = fiftyFifty(a, 4);
        expect(gone).toHaveLength(2);
        expect(gone).not.toContain(a);
        expect(new Set(gone).size).toBe(2);
      }
    }
  });
});

describe("movie scenes", () => {
  it("a round never gets more than two scenes", async () => {
    const { pickRound, MAX_SCENES_PER_ROUND } = await import("./engine");
    const scenes = Array.from({ length: 10 }, (_, i) => ({
      ...q(`tv-s${i}`),
      type: "scene" as const,
    }));
    const normal = Array.from({ length: 20 }, (_, i) => q(`tv-${i}`));
    for (let i = 0; i < 50; i++) {
      const r = pickRound([...scenes, ...normal]);
      expect(r).toHaveLength(15);
      expect(r.filter((x) => x.type === "scene").length).toBeLessThanOrEqual(MAX_SCENES_PER_ROUND);
    }
  });
});

describe("song clips", () => {
  it("a round gets at most three clips and never the same song twice", async () => {
    const { pickRound, MAX_CLIPS_PER_ROUND } = await import("./engine");
    const clips = Array.from({ length: 10 }, (_, i) => ({
      ...q(`mus-c${i}`),
      type: "clip" as const,
      song: `song-${i}`,
    }));
    // A lyric question about each of the same songs.
    const lyrics = Array.from({ length: 10 }, (_, i) => ({ ...q(`mus-l${i}`), song: `song-${i}` }));
    const normal = Array.from({ length: 20 }, (_, i) => q(`mus-${i}`));
    for (let i = 0; i < 50; i++) {
      const r = pickRound([...clips, ...lyrics, ...normal]);
      expect(r).toHaveLength(15);
      expect(r.filter((x) => x.type === "clip").length).toBeLessThanOrEqual(MAX_CLIPS_PER_ROUND);
      const songs = r.flatMap((x) => (x.song ? [x.song] : []));
      expect(new Set(songs).size).toBe(songs.length);
    }
  });
});

describe("grown-up round mix", () => {
  const make = (prefix: string, difficulty: "easy" | "medium" | "hard" | "expert", count: number) =>
    Array.from({ length: count }, (_, i) => ({ ...q(`${prefix}-${i}`), difficulty }));
  const pool = [
    ...make("e", "easy", 30),
    ...make("m", "medium", 20),
    ...make("h", "hard", 10),
    ...make("x", "expert", 5),
  ];
  it("takes 5 easy, 6 medium, 3 hard and finishes on one Blizzard", async () => {
    const { pickRound, GROWN_UP_MIX, isBlizzard } = await import("./engine");
    for (let i = 0; i < 30; i++) {
      const r = pickRound(pool, [], 15, Math.random, GROWN_UP_MIX);
      const count = (d: string) => r.filter((x) => x.difficulty === d).length;
      expect([count("easy"), count("medium"), count("hard"), count("expert")]).toEqual([
        5, 6, 3, 1,
      ]);
      expect(isBlizzard(r[14])).toBe(true);
      expect(r.slice(0, 14).some(isBlizzard)).toBe(false);
    }
  });
  it("tops up from other levels when one runs short, without extra Blizzards", async () => {
    const { pickRound, GROWN_UP_MIX } = await import("./engine");
    const thin = [...make("e", "easy", 30), ...make("m", "medium", 2), ...make("x", "expert", 3)];
    const r = pickRound(thin, [], 15, Math.random, GROWN_UP_MIX);
    expect(r).toHaveLength(15);
    expect(r.filter((x) => x.difficulty === "expert")).toHaveLength(1);
  });
  it("still works with no Blizzard questions at all", async () => {
    const { pickRound, GROWN_UP_MIX } = await import("./engine");
    const r = pickRound(make("e", "easy", 30), [], 15, Math.random, GROWN_UP_MIX);
    expect(r).toHaveLength(15);
  });
  it("the Snowball can never land on the Blizzard (last question)", async () => {
    const { pickSnowball } = await import("./engine");
    for (let i = 0; i < 200; i++) expect(pickSnowball(15)).toBeLessThan(14);
  });
});
