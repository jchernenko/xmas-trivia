import { describe, expect, it } from "vitest";
import { MIDWAY_INDEX } from "./engine";
import { chooseReaction } from "./host";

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
