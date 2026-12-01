import { pickLine, quipFor, type Line } from "../audio/media";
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

/** Santa's end-of-round verdict. */
export const verdictFor = (correct: number, total: number) =>
  pickLine("santa", total > 0 && correct / total >= NICE_SHARE ? "nice" : "naughty");
