import { describe, expect, it } from "vitest";
import { buildAwards } from "./awards";
import type { ScoreEntry } from "../types";

const e = (
  initials: string,
  category: ScoreEntry["category"],
  score: number,
  at = 1,
): ScoreEntry => ({
  initials,
  category,
  score,
  correct: 0,
  at,
});

describe("buildAwards", () => {
  it("an empty night is just the intro and outro", () => {
    expect(buildAwards([]).map((a) => a.key)).toEqual(["intro", "outro"]);
  });
  it("runs category champs, most rounds, coal, then the grand champion", () => {
    const scores = [
      e("AAA", "music", 2000, 1),
      e("AAA", "music", 1500, 2),
      e("AAA", "general", 900, 3),
      e("BBB", "music", 300, 4),
      e("KID", "kidslittle", 100, 5),
    ];
    const awards = buildAwards(scores);
    expect(awards.map((a) => a.key)).toEqual([
      "intro",
      "general",
      "music",
      "kidslittle",
      "hobby",
      "coal",
      "overall",
      "outro",
    ]);
    expect(awards.find((a) => a.key === "music")?.winner?.initials).toBe("AAA");
    expect(awards.find((a) => a.key === "hobby")?.winner?.detail).toBe("3 rounds played");
    // Kids never get coal, even with the lowest score of the night.
    expect(awards.find((a) => a.key === "coal")?.winner?.initials).toBe("BBB");
    expect(awards.find((a) => a.key === "overall")?.winner?.initials).toBe("AAA");
  });
  it("kids' scores don't count for the grand champion", () => {
    const awards = buildAwards([e("KID", "kidsbig", 2200), e("MOM", "christmas", 1000)]);
    expect(awards.find((a) => a.key === "overall")?.winner?.initials).toBe("MOM");
  });
});
