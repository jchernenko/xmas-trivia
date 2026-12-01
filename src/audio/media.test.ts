import { afterEach, describe, expect, it } from "vitest";
import clean from "../data/lines.json";
import naughty from "../data/lines-naughty.json";
import { pickLine, setNaughty } from "./media";

afterEach(() => setNaughty(false));

describe("pickLine", () => {
  it("uses clean lines by default", () => {
    for (let i = 0; i < 20; i++)
      expect(clean.elf.correct).toContain(pickLine("elf", "correct").text);
  });
  it("uses the naughty set when naughty mode is on", () => {
    setNaughty(true);
    for (let i = 0; i < 20; i++)
      expect(naughty.santa.intro).toContain(pickLine("santa", "intro").text);
  });
  it("naughty set covers every kind the clean set has", () => {
    for (const speaker of ["santa", "elf"] as const) {
      expect(Object.keys(naughty[speaker]).sort()).toEqual(Object.keys(clean[speaker]).sort());
    }
  });
});
