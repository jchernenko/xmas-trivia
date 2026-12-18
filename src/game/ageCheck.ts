/** A grown-up check for naughty mode: a times-table question from 2 to 5 (e.g. 4 × 3). Instant for
 *  adults with a drink in hand, a speed bump for little kids. The on-screen "no kids nearby" warning is
 *  the real safeguard. */
export interface MathCheck {
  a: number;
  b: number;
  answer: number;
}

export function makeMathCheck(rng: () => number = Math.random): MathCheck {
  const a = 2 + Math.floor(rng() * 4); // 2–5
  const b = 2 + Math.floor(rng() * 4); // 2–5
  return { a, b, answer: a * b };
}
