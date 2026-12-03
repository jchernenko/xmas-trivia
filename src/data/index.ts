import { isKids, type Category, type Question } from "../types";
import { hasClip, hasScene } from "../audio/media";

// Every *.json in ./questions is a question bank. A missing bank (e.g. not drafted yet) is fine.
const banks = import.meta.glob<Question[]>("./questions/*.json", {
  eager: true,
  import: "default",
});

export const ALL_QUESTIONS: Question[] = Object.values(banks).flat();

/** Questions that can actually be played: not disabled by the admin, and clip audio present. */
export function playablePool(category: Category, disabled: readonly string[]): Question[] {
  return ALL_QUESTIONS.filter(
    (q) =>
      (category === "mixtape" ? !isKids(q.category) : q.category === category) &&
      !disabled.includes(q.id) &&
      (q.type !== "clip" || (q.audio !== undefined && hasClip(q.audio))) &&
      // Scenes only play once they're recorded.
      (q.type !== "scene" || hasScene(q.id)),
  );
}
