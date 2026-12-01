import { describe, expect, it } from "vitest";
import { makeMathCheck } from "./ageCheck";

describe("makeMathCheck", () => {
  it("makes a 2-digit × 1-digit question with the right answer", () => {
    for (let i = 0; i < 200; i++) {
      const q = makeMathCheck();
      expect(q.a).toBeGreaterThanOrEqual(12);
      expect(q.a).toBeLessThanOrEqual(25);
      expect(q.b).toBeGreaterThanOrEqual(3);
      expect(q.b).toBeLessThanOrEqual(9);
      expect(q.answer).toBe(q.a * q.b);
    }
  });
  it("covers the full range", () => {
    expect(makeMathCheck(() => 0)).toEqual({ a: 12, b: 3, answer: 36 });
    expect(makeMathCheck(() => 0.999)).toEqual({ a: 25, b: 9, answer: 225 });
  });
});
