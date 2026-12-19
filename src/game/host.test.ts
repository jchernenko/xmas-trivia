import { describe, expect, it } from "vitest";
import { MIDWAY_INDEX } from "./engine";
import { chooseReaction, shouldHurry, singsVerdict, VERDICT_HEADING, verdictTier } from "./host";
import nice from "../data/lines.json";
import naughty from "../data/lines-naughty.json";
import kidLines from "../data/lines-kids.json";

const ctx = (o: Partial<Parameters<typeof chooseReaction>[0]>) => ({
  index: 1,
  isRight: true,
  timedOut: false,
  right: 1,
  wrong: 0,
  ...o,
});
const always = () => 0; // elf always reacts
const never = () => 0.99; // elf never reacts

describe("chooseReaction", () => {
  it("Santa cheers a 3-in-a-row streak", () => {
    expect(chooseReaction(ctx({ right: 3 }), never)).toEqual({ speaker: "santa", kind: "streak" });
  });
  it("Santa threatens coal after 3 wrong in a row", () => {
    expect(chooseReaction(ctx({ isRight: false, right: 0, wrong: 3 }), never)).toEqual({
      speaker: "santa",
      kind: "cold",
    });
  });
  it("Santa checks in at the halfway point", () => {
    expect(chooseReaction(ctx({ index: MIDWAY_INDEX }), never)).toEqual({
      speaker: "santa",
      kind: "midway",
    });
  });
  it("a streak beats the halfway check-in", () => {
    expect(chooseReaction(ctx({ index: MIDWAY_INDEX, right: 3 }), never)?.kind).toBe("streak");
  });
  it("otherwise the elf reacts some of the time", () => {
    expect(chooseReaction(ctx({}), always)).toEqual({ speaker: "elf", kind: "correct" });
    expect(chooseReaction(ctx({ isRight: false, wrong: 1 }), always)?.kind).toBe("wrong");
    expect(chooseReaction(ctx({ isRight: false, timedOut: true, wrong: 1 }), always)?.kind).toBe(
      "timeout",
    );
    expect(chooseReaction(ctx({}), never)).toBeNull();
  });
});

describe("verdictTier", () => {
  it("grades a 15-question round from perfect down to coal", () => {
    expect(verdictTier(15, 15)).toBe("perfect");
    expect(verdictTier(14, 15)).toBe("great");
    expect(verdictTier(12, 15)).toBe("great");
    expect(verdictTier(11, 15)).toBe("good");
    expect(verdictTier(9, 15)).toBe("good");
    expect(verdictTier(8, 15)).toBe("close");
    expect(verdictTier(6, 15)).toBe("close");
    expect(verdictTier(5, 15)).toBe("coal");
    expect(verdictTier(0, 15)).toBe("coal");
  });
  it("treats an empty round as coal", () => {
    expect(verdictTier(0, 0)).toBe("coal");
  });
});

describe("verdict lines", () => {
  const tiers = ["perfect", "great", "good", "close", "coal"] as const;
  it("has lines for every tier in both modes", () => {
    for (const set of [nice, naughty])
      for (const t of tiers)
        expect((set.santa as Record<string, string[]>)[t]?.length).toBeGreaterThan(0);
  });
  it("kids keep their own nice/naughty verdicts", () => {
    expect(kidLines.santa.nice.length).toBeGreaterThan(0);
    expect(kidLines.santa.naughty.length).toBeGreaterThan(0);
  });
  it("every tier has a heading", () => {
    for (const t of tiers) expect(VERDICT_HEADING[t]).toBeTruthy();
  });
});

describe("singing verdicts", () => {
  it("always sings a perfect score", () => {
    expect(singsVerdict("perfect", () => 0.99)).toBe(true);
  });
  it("sings coal about a third of the time", () => {
    expect(singsVerdict("coal", () => 0.1)).toBe(true);
    expect(singsVerdict("coal", () => 0.5)).toBe(false);
  });
  it("never sings the middle levels", () => {
    for (const t of ["great", "good", "close"] as const)
      expect(singsVerdict(t, () => 0)).toBe(false);
  });
  it("has songs in both modes", () => {
    for (const set of [nice, naughty]) {
      expect(set.singer.perfect.length).toBeGreaterThan(0);
      expect(set.singer.coal.length).toBeGreaterThan(0);
    }
  });
});

describe("low-time hurry", () => {
  it("hurries on some questions, not all", () => {
    expect(shouldHurry(false, () => 0.1)).toBe(true);
    expect(shouldHurry(false, () => 0.9)).toBe(false);
  });
  it("never hurries the Blizzard finale", () => {
    expect(shouldHurry(true, () => 0)).toBe(false);
  });
  it("has hurry lines for nice, naughty and kids", () => {
    for (const set of [nice, naughty, kidLines]) expect(set.elf.hurry.length).toBeGreaterThan(0);
  });
});
