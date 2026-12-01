export type Category = "general" | "music" | "tvmovies" | "christmas";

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
];

export const categoryLabel = (c: Category | "all") =>
  c === "all" ? "Overall" : (CATEGORIES.find((x) => x.id === c)?.label ?? c);

export type QuestionType = "mc" | "clip" | "voice";

export interface Question {
  id: string;
  category: Category;
  type: QuestionType;
  prompt: string;
  choices: string[];
  answer: number;
  fact?: string;
  difficulty?: "easy" | "medium" | "hard";
  confidence?: "high" | "check";
  /** voice: text read aloud by the AI voice (also shown on screen if the audio is missing) */
  script?: string;
  voiceStyle?: string;
  /** clip: file name inside src/assets/audio/clips */
  audio?: string;
}

export interface ScoreEntry {
  initials: string;
  category: Category;
  score: number;
  correct: number;
  at: number;
}
