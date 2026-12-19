import { pickLine, quipFor, type Line, type SantaKind } from "../audio/media";
import { midwayIndex, NICE_SHARE, ROUND_LENGTH } from "./engine";

export interface AnswerContext {
  /** the question just answered */
  questionId?: string;
  /** 0-based question index */
  index: number;
  isRight: boolean;
  timedOut: boolean;
  /** questions in this round (defaults to the grown-up round length) */
  total?: number;
  /** consecutive right / wrong answers including this one */
  right: number;
  wrong: number;
}

/** How often MC Jingles reacts when Santa has nothing to say. */
export const ELF_REACTION_RATE = 0.6;

/** The clock goes red (and MC Jingles may hurry them up) with this much time left. */
export const LOW_TIME_MS = 5000;
/** How often MC Jingles says "Tick tock!" when the clock runs low: often enough to be funny,
 *  not every question. */
export const HURRY_RATE = 0.4;
/** Whether MC Jingles hurries the player on this question. Never on the Blizzard finale, which
 *  stays tense and quiet. */
export const shouldHurry = (blizzard: boolean, rng: () => number = Math.random) =>
  !blizzard && rng() < HURRY_RATE;

export type Reaction =
  | { speaker: "santa"; kind: "streak" | "cold" | "midway" }
  | { speaker: "elf"; kind: "correct" | "wrong" | "timeout" }
  | null;

/** Santa interjects on streaks, cold runs and at the halfway point; otherwise the elf reacts. */
export function chooseReaction(ctx: AnswerContext, rng: () => number = Math.random): Reaction {
  if (ctx.isRight && (ctx.right === 3 || ctx.right === 6))
    return { speaker: "santa", kind: "streak" };
  if (!ctx.isRight && ctx.wrong === 3) return { speaker: "santa", kind: "cold" };
  if (ctx.index === midwayIndex(ctx.total ?? ROUND_LENGTH))
    return { speaker: "santa", kind: "midway" };
  if (rng() >= ELF_REACTION_RATE) return null;
  return {
    speaker: "elf",
    kind: ctx.isRight ? "correct" : ctx.timedOut ? "timeout" : "wrong",
  };
}

/** A question's own quip beats everything; otherwise Santa interjects or the elf reacts. */
export function reactionFor(ctx: AnswerContext): Line | null {
  const quip = ctx.questionId ? quipFor(ctx.questionId) : undefined;
  if (quip) return quip;
  const r = chooseReaction(ctx);
  if (!r) return null;
  return r.speaker === "santa" ? pickLine("santa", r.kind) : pickLine("elf", r.kind);
}

/** How a grown-up round went, from a perfect score down to coal. Nice list starts at NICE_SHARE. */
export type Verdict = "perfect" | "great" | "good" | "close" | "coal";
export const GREAT_SHARE = 0.8;
export const CLOSE_SHARE = 0.4;

export function verdictTier(correct: number, total: number): Verdict {
  if (total <= 0) return "coal";
  const share = correct / total;
  if (correct >= total) return "perfect";
  if (share >= GREAT_SHARE) return "great";
  if (share >= NICE_SHARE) return "good";
  if (share >= CLOSE_SHARE) return "close";
  return "coal";
}

/** The heading shown with Santa's verdict on the name screen. */
export const VERDICT_HEADING: Record<Verdict, string> = {
  perfect: "🏆 PERFECT SCORE! 🏆",
  great: "⭐ TOP OF THE NICE LIST ⭐",
  good: "🎄 NICE LIST 🎄",
  close: "😬 SO CLOSE 😬",
  coal: "🪨 COAL 🪨",
};

/** How often a coal round gets Santa's sung coal carol instead of a spoken line. A perfect
 *  score is rare, so it always gets the serenade. */
export const COAL_SONG_RATE = 1 / 3;

/** Whether Santa sings this verdict (his singing voice) instead of speaking it. */
export const singsVerdict = (tier: Verdict, rng: () => number = Math.random) =>
  tier === "perfect" || (tier === "coal" && rng() < COAL_SONG_RATE);

/** Santa's end-of-round verdict. Kids keep their gentle two-way nice/naughty lines. */
export function verdictFor(
  correct: number,
  total: number,
  kids = false,
  rng: () => number = Math.random,
) {
  if (kids) {
    const kind = total > 0 && correct / total >= NICE_SHARE ? "nice" : "naughty";
    return { line: pickLine("santa", kind as SantaKind), heading: null };
  }
  const tier = verdictTier(correct, total);
  const line =
    singsVerdict(tier, rng) && (tier === "perfect" || tier === "coal")
      ? pickLine("singer", tier)
      : pickLine("santa", tier);
  return { line, heading: VERDICT_HEADING[tier] };
}
