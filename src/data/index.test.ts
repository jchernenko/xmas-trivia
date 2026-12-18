import { describe, expect, it } from "vitest";
import { ALL_QUESTIONS, playablePool } from "./index";
import { hasClip, hasScene } from "../audio/media";

describe("playablePool", () => {
  it("Mixtape draws from every question bank", () => {
    const mix = playablePool("mixtape", []);
    expect(new Set(mix.map((q) => q.category))).toEqual(
      new Set(["general", "music", "tvmovies", "christmas"]),
    );
    expect(mix.length).toBe(
      ALL_QUESTIONS.filter(
        (q) =>
          (q.type !== "clip" || (q.audio !== undefined && hasClip(q.audio))) &&
          !q.category.startsWith("kids") &&
          (q.type !== "scene" || hasScene(q.id)),
      ).length,
    );
  });
  it("Kids' Corner banks stay out of the Mixtape and have their own pools", () => {
    expect(playablePool("mixtape", []).some((q) => q.category.startsWith("kids"))).toBe(false);
    expect(playablePool("kidslittle", []).length).toBeGreaterThanOrEqual(10);
    expect(playablePool("kidsbig", []).length).toBeGreaterThanOrEqual(10);
  });
  it("a single category only returns its own questions, minus disabled ones", () => {
    const music = playablePool("music", ["mus-001"]);
    expect(music.every((q) => q.category === "music")).toBe(true);
    expect(music.some((q) => q.id === "mus-001")).toBe(false);
  });
});

describe("movie scenes", () => {
  it("unrecorded scenes stay out of rounds", () => {
    const pool = playablePool("tvmovies", []);
    expect(pool.filter((q) => q.type === "scene").every((q) => hasScene(q.id))).toBe(true);
  });
});
