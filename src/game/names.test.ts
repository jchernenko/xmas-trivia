import { describe, expect, it } from "vitest";
import { cleanName, isFamilyFriendly, isValidName } from "./names";

describe("player names", () => {
  it("cleans up what was typed", () => {
    expect(cleanName("  dave  ")).toBe("DAVE");
    expect(cleanName("mary   jo")).toBe("MARY JO");
    expect(cleanName("BARTHOLOMEW THE GREAT")).toBe("BARTHOLOME");
  });
  it("accepts real names and rejects junk", () => {
    for (const ok of ["DAVE", "MARY JO", "O'BRIEN", "ANNE-MARIE", "J"])
      expect(isValidName(ok)).toBe(true);
    for (const bad of ["", " DAVE", "DAVE ", "D4VE", "<B>", "DAVE!!", "ABCDEFGHIJK"])
      expect(isValidName(bad)).toBe(false);
  });
  it("blocks swears, even split up, without blocking innocent names", () => {
    for (const bad of ["FUCK", "F U C K", "SH-IT", "BIG BUTTS", "ASS", "POOP", "BITCHY"]) {
      expect(isFamilyFriendly(bad), bad).toBe(false);
    }
    for (const ok of [
      "CASSIE",
      "HANCOCK",
      "GRAPE",
      "DICK",
      "BASS",
      "MASSEY",
      "TITUS",
      "HELLEN",
      "SHELL",
    ]) {
      expect(isFamilyFriendly(ok), ok).toBe(true);
    }
  });
});
