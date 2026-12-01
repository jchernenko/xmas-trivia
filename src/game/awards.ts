import { isKids, type Category, type ScoreEntry } from "../types";

export type AwardKey = "intro" | Category | "hobby" | "coal" | "overall" | "outro";

export interface Award {
  key: AwardKey;
  /** Shown big on screen once Santa reveals it. */
  winner?: { initials: string; detail: string };
}

const CATEGORY_ORDER: Category[] = [
  "general",
  "tvmovies",
  "music",
  "christmas",
  "mixtape",
  "kidslittle",
  "kidsbig",
];

const best = (list: ScoreEntry[]) => [...list].sort((a, b) => b.score - a.score || a.at - b.at)[0];

/**
 * The awards show, in order: category champions (only boards someone played), the most
 * dedicated player, the lowest grown-up score, then the overall champion. Kids get their
 * trophies but never the Lump of Coal.
 */
export function buildAwards(scores: ScoreEntry[]): Award[] {
  const awards: Award[] = [{ key: "intro" }];
  for (const c of CATEGORY_ORDER) {
    const top = best(scores.filter((e) => e.category === c));
    if (top)
      awards.push({
        key: c,
        winner: { initials: top.initials, detail: `${top.score.toLocaleString()} points` },
      });
  }
  const rounds = new Map<string, number>();
  for (const e of scores) rounds.set(e.initials, (rounds.get(e.initials) ?? 0) + 1);
  const [busiest, count] = [...rounds.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  if (busiest && count && count >= 3) {
    awards.push({ key: "hobby", winner: { initials: busiest, detail: `${count} rounds played` } });
  }
  const grownUps = scores.filter((e) => !isKids(e.category));
  if (grownUps.length >= 3) {
    const worst = [...grownUps].sort((a, b) => a.score - b.score || a.at - b.at)[0];
    awards.push({
      key: "coal",
      winner: { initials: worst.initials, detail: `${worst.score.toLocaleString()} points` },
    });
  }
  const champ = best(grownUps);
  if (champ) {
    awards.push({
      key: "overall",
      winner: { initials: champ.initials, detail: `${champ.score.toLocaleString()} points` },
    });
  }
  awards.push({ key: "outro" });
  return awards;
}
