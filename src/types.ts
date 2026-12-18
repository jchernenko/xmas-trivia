/** The four question banks. */
export type QuestionCategory =
  "general" | "music" | "tvmovies" | "christmas" | "kidslittle" | "kidsbig";
export const KID_CATEGORIES = ["kidslittle", "kidsbig"] as const;
export const isKids = (c: string) => (KID_CATEGORIES as readonly string[]).includes(c);
/** What a player can pick: a bank, or the Mixtape that draws from all of them. */
export type Category = QuestionCategory | "mixtape";

export const CATEGORIES: { id: Category; label: string; icon: string; blurb: string }[] = [
  { id: "general", label: "General 90's", icon: "📼", blurb: "Pogs, dial-up & Dunkaroos" },
  { id: "music", label: "Music", icon: "💿", blurb: "Name that tune, dude" },
  { id: "tvmovies", label: "TV & Movies", icon: "📺", blurb: "Must-see TV" },
  {
    id: "christmas",
    label: "90's Christmas",
    icon: "🎄",
    blurb: "Keep the change, ya filthy animal",
  },
  {
    id: "mixtape",
    label: "Mixtape",
    icon: "📻",
    blurb: "A little bit of everything, all mixed up",
  },
];

/** Kids' Corner: two age groups, each with its own questions and scoreboard. */
export const KIDS: { id: Category; label: string; icon: string; ages: string }[] = [
  { id: "kidslittle", label: "Little Elves", icon: "🐣", ages: "ages 4–7" },
  { id: "kidsbig", label: "Big Elves", icon: "🦌", ages: "ages 8–12" },
];

export const categoryLabel = (c: Category | "all"): string =>
  c === "all"
    ? "Overall"
    : (CATEGORIES.find((x) => x.id === c)?.label ?? KIDS.find((x) => x.id === c)?.label ?? c);

export type QuestionType = "mc" | "clip" | "voice" | "scene";

/** A line in a North Pole Players scene: who says it, and what. */
export type SceneLine = ["santa" | "elf", string];

export interface Question {
  id: string;
  category: QuestionCategory;
  type: QuestionType;
  prompt: string;
  choices: string[];
  answer: number;
  fact?: string;
  difficulty?: "easy" | "medium" | "hard" | "expert";
  confidence?: "high" | "check";
  /** voice: text read aloud by the AI voice (also shown on screen if the audio is missing) */
  script?: string;
  voiceStyle?: string;
  /** scene: Santa & MC Jingles act out a famous movie scene (their own words), Nice and Naughty takes. */
  scene?: { sfx: string; nice: SceneLine[]; naughty: SceneLine[] };
  /** clip: file name inside src/assets/audio/clips (cut from songs/ by `npm run audio:clips`) */
  audio?: string;
  /** clip: the song the intro comes from, where it starts (seconds into the full MP3) and its length. */
  clip?: { title: string; artist: string; start?: number; seconds?: number };
  /** One key per real song (e.g. "torn"), on any question about it: a round never repeats a song. */
  song?: string;
  /** Set when choices are shuffled: the original index of each displayed choice (for per-choice audio). */
  choiceOrder?: number[];
}

export interface ScoreEntry {
  initials: string;
  category: Category;
  score: number;
  correct: number;
  at: number;
}
