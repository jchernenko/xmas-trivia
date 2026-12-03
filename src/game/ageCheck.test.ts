import { describe, expect, it } from "vitest";
import { makeMathCheck } from "./ageCheck";

describe("makeMathCheck", () => {
  it("asks a 6-to-9 times-table question with the right answer", () => {
    for (let i = 0; i < 200; i++) {
      const q = makeMathCheck();
      for (const n of [q.a, q.b]) {
        expect(n).toBeGreaterThanOrEqual(6);
        expect(n).toBeLessThanOrEqual(9);
      }
      expect(q.answer).toBe(q.a * q.b);
    }
  });
  it("covers the full range", () => {
    expect(makeMathCheck(() => 0)).toEqual({ a: 6, b: 6, answer: 36 });
    expect(makeMathCheck(() => 0.999)).toEqual({ a: 9, b: 9, answer: 81 });
  });
});
