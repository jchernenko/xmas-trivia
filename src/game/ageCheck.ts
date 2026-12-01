/** A grown-up check for naughty mode: two-digit × one-digit multiplication (e.g. 17 × 6). Easy
 *  for adults with a drink in hand, a wall for most young kids. */
export interface MathCheck {
  a: number;
  b: number;
  answer: number;
}

export function makeMathCheck(rng: () => number = Math.random): MathCheck {
  const a = 12 + Math.floor(rng() * 14); // 12–25
  const b = 3 + Math.floor(rng() * 7); // 3–9
  return { a, b, answer: a * b };
}
