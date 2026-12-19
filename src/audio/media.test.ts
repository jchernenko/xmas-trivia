import { afterEach, describe, expect, it } from "vitest";
import clean from "../data/lines.json";
import naughty from "../data/lines-naughty.json";
import { pickLine, setNaughty, subtitle } from "./media";

afterEach(() => setNaughty(false));

describe("subtitle", () => {
  it("drops the voice's pause markers so they never show on screen", () => {
    expect(subtitle('Tickle Me Elmo incident. <break time="0.8s" /> So here\'s M C Jingles!')).toBe(
      "Tickle Me Elmo incident. So here's M C Jingles!",
    );
    expect(subtitle('Kidding!<break time="0.6s"/> ...Mostly.')).toBe("Kidding! ...Mostly.");
    expect(subtitle("No markers here.")).toBe("No markers here.");
  });
  it("no host line shows a marker", () => {
    setNaughty(true);
    for (let i = 0; i < 200; i++) expect(pickLine("santa", "streak").text).not.toContain("<");
  });
});

describe("pickLine", () => {
  it("uses clean lines by default", () => {
    for (let i = 0; i < 20; i++)
      expect(clean.elf.correct.map(subtitle)).toContain(pickLine("elf", "correct").text);
  });
  it("uses the naughty set when naughty mode is on", () => {
    setNaughty(true);
    for (let i = 0; i < 20; i++)
      expect(naughty.santa.intro.map(subtitle)).toContain(pickLine("santa", "intro").text);
  });
  it("naughty set covers every kind the clean set has", () => {
    for (const speaker of ["santa", "elf"] as const) {
      // Heckles only play on the scoreboard, which is always Nice, so they have no naughty version.
      const kinds = Object.keys(clean[speaker]).filter((k) => k !== "heckle");
      expect(Object.keys(naughty[speaker]).sort()).toEqual(kinds.sort());
    }
  });
});

describe("quipFor", () => {
  it("returns the nice or naughty quip for the current mode", async () => {
    const quips = (await import("../data/quips.json")).default as Record<
      string,
      { nice: string; naughty: string }
    >;
    const { quipFor } = await import("./media");
    const id = Object.keys(quips)[0];
    expect(quipFor(id)?.text).toBe(quips[id].nice);
    setNaughty(true);
    expect(quipFor(id)?.text).toBe(quips[id].naughty);
    expect(quipFor("no-such-question")).toBeUndefined();
  });
  it("every quip belongs to a real question", async () => {
    const quips = (await import("../data/quips.json")).default;
    const { ALL_QUESTIONS } = await import("../data");
    const ids = new Set(ALL_QUESTIONS.map((q) => q.id));
    for (const id of Object.keys(quips)) expect(ids.has(id), id).toBe(true);
  });
});

describe("heckles", () => {
  it("are always the clean lines, even if Naughty mode was left on", () => {
    setNaughty(true);
    for (let i = 0; i < 30; i++)
      expect(clean.elf.heckle.map(subtitle)).toContain(pickLine("elf", "heckle").text);
  });
});

describe("speaker speed", () => {
  it("Santa plays faster than recorded, the elf at normal speed", async () => {
    const { SPEAKER_RATE } = await import("./media");
    expect(SPEAKER_RATE.santa).toBeGreaterThan(1);
    expect(SPEAKER_RATE.elf).toBe(1);
    // Speeding up the singing would wreck the tune.
    expect(SPEAKER_RATE.singer).toBe(1);
  });
});
