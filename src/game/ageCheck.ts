/** A grown-up check for naughty mode: a times-table question from 6 to 9 (e.g. 7 × 8). Easy for
 *  adults with a drink in hand, a wall for little kids. The on-screen "no kids nearby" warning is
 *  the real safeguard. */
export interface MathCheck {
  a: number;
  b: number;
  answer: number;
}

export function makeMathCheck(rng: () => number = Math.random): MathCheck {
  const a = 6 + Math.floor(rng() * 4); // 6–9
  const b = 6 + Math.floor(rng() * 4); // 6–9
  return { a, b, answer: a * b };
}
