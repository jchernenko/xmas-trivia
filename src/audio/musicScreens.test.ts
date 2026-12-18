import { describe, expect, it } from "vitest";
import { musicPlaysOn } from "./musicScreens";

describe("musicPlaysOn", () => {
  it("plays on the scoreboard and every menu around a game", () => {
    for (const s of ["attract", "pick", "kids", "initials", "results"] as const)
      expect(musicPlaysOn(s)).toBe(true);
  });
  it("is quiet during a game, the awards ceremony and the admin panel", () => {
    for (const s of ["round", "ceremony", "admin"] as const) expect(musicPlaysOn(s)).toBe(false);
  });
});
