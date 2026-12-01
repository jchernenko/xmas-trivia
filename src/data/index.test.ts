import { describe, expect, it } from "vitest";
import { ALL_QUESTIONS, playablePool } from "./index";

describe("playablePool", () => {
  it("Mixtape draws from every question bank", () => {
    const mix = playablePool("mixtape", []);
    expect(new Set(mix.map((q) => q.category))).toEqual(
      new Set(["general", "music", "tvmovies", "christmas"]),
    );
    expect(mix.length).toBe(ALL_QUESTIONS.filter((q) => q.type !== "clip").length);
  });
  it("a single category only returns its own questions, minus disabled ones", () => {
    const music = playablePool("music", ["mus-001"]);
    expect(music.every((q) => q.category === "music")).toBe(true);
    expect(music.some((q) => q.id === "mus-001")).toBe(false);
  });
});
