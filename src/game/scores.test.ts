import { describe, expect, it } from "vitest";
import { addScore, loadRecent, loadScores, pushRecent, rankOf, topScores } from "./scores";
import type { ScoreEntry } from "../types";

function memStorage(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
}

const e = (
  initials: string,
  score: number,
  at: number,
  category: ScoreEntry["category"] = "music",
): ScoreEntry => ({
  initials,
  score,
  at,
  category,
  correct: 0,
});

describe("scores", () => {
  it("persists and sorts high to low, earlier entry wins ties", () => {
    const s = memStorage();
    addScore(e("AAA", 500, 1), s);
    addScore(e("BBB", 900, 2), s);
    addScore(e("CCC", 500, 0), s);
    expect(topScores(loadScores(s), "music").map((x) => x.initials)).toEqual(["BBB", "CCC", "AAA"]);
  });
  it("filters by category, and 'all' includes every category", () => {
    const all = [e("AAA", 1, 1, "music"), e("BBB", 2, 2, "general")];
    expect(topScores(all, "general")).toHaveLength(1);
    expect(topScores(all, "all")).toHaveLength(2);
  });
  it("ranks an entry within its board", () => {
    const mine = e("ME", 700, 5);
    const all = [e("A", 900, 1), mine, e("B", 100, 2)];
    expect(rankOf(all, mine, "music")).toBe(2);
  });
  it("survives broken storage", () => {
    const broken = { ...memStorage(), getItem: () => "{not json" } as Storage;
    expect(loadScores(broken)).toEqual([]);
  });
  it("keeps recent ids de-duplicated and capped", () => {
    const s = memStorage();
    pushRecent(["a", "b"], s);
    pushRecent(["b", "c"], s);
    expect(loadRecent(s)).toEqual(["a", "b", "c"]);
    pushRecent(
      Array.from({ length: 100 }, (_, i) => `x${i}`),
      s,
    );
    expect(loadRecent(s)).toHaveLength(60);
  });
});

describe("kids' boards", () => {
  it("kids' scores don't appear on the grown-up Overall board", () => {
    const all = [e("KID", 1900, 1, "kidslittle"), e("MOM", 900, 2, "music")];
    expect(topScores(all, "all").map((x) => x.initials)).toEqual(["MOM"]);
    expect(topScores(all, "kidslittle").map((x) => x.initials)).toEqual(["KID"]);
  });
});

describe("syncing with the kiosk server", () => {
  it("merges server and browser scores without duplicates", async () => {
    const { mergeScores, missingFrom } = await import("./scores");
    const a = e("AAA", 100, 1),
      b = e("BBB", 200, 2),
      c = e("CCC", 300, 3);
    expect(mergeScores([a, b], [b, c]).map((x) => x.initials)).toEqual(["AAA", "BBB", "CCC"]);
    expect(missingFrom([a, b], [b, c]).map((x) => x.initials)).toEqual(["CCC"]);
  });
});

describe("new champion", () => {
  it("only when the new score takes #1 from someone else", async () => {
    const { isNewChampion } = await import("./scores");
    const first = e("AAA", 1000, 1);
    expect(isNewChampion([first], first)).toBe(false); // nobody to dethrone
    const better = e("BBB", 1500, 2);
    expect(isNewChampion([first, better], better)).toBe(true);
    const worse = e("CCC", 500, 3);
    expect(isNewChampion([first, better, worse], worse)).toBe(false);
    const tie = e("DDD", 1500, 4);
    expect(isNewChampion([first, better, tie], tie)).toBe(false); // earlier score wins ties
  });
});
