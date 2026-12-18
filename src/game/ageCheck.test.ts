import { describe, expect, it } from "vitest";
import { makeMathCheck } from "./ageCheck";

describe("makeMathCheck", () => {
  it("asks a 2-to-5 times-table question with the right answer", () => {
    for (let i = 0; i < 200; i++) {
      const q = makeMathCheck();
      for (const n of [q.a, q.b]) {
        expect(n).toBeGreaterThanOrEqual(2);
        expect(n).toBeLessThanOrEqual(5);
      }
      expect(q.answer).toBe(q.a * q.b);
    }
  });
  it("covers the full range", () => {
    expect(makeMathCheck(() => 0)).toEqual({ a: 2, b: 2, answer: 4 });
    expect(makeMathCheck(() => 0.999)).toEqual({ a: 5, b: 5, answer: 25 });
  });
});
