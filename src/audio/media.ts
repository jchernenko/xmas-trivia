/**
 * Pre-generated audio bundled with the app (works offline). Any file can be missing; callers get
 * `undefined` and carry on silently.
 *   host/<kind>-<n>.mp3   host voice lines, e.g. host/correct-1.mp3
 *   voice/<questionId>.mp3  voice-question readings, e.g. voice/mus-021.mp3
 *   clips/<file>.mp3      song intros for clip questions
 */
const files = import.meta.glob<string>("../assets/audio/**/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});

const byPath = new Map(
  Object.entries(files).map(([path, url]) => [path.replace("../assets/audio/", ""), url]),
);

export type HostKind = "start" | "correct" | "wrong" | "great" | "meh";

export function hostLineUrl(kind: HostKind): string | undefined {
  const options = [...byPath.entries()].filter(([p]) => p.startsWith(`host/${kind}-`));
  if (!options.length) return undefined;
  return options[Math.floor(Math.random() * options.length)][1];
}

export const voiceUrl = (questionId: string) => byPath.get(`voice/${questionId}.mp3`);
export const clipUrl = (file: string) => byPath.get(`clips/${file}`);
export const hasClip = (file: string) => byPath.has(`clips/${file}`);

let muted = false;
export const setMuted = (m: boolean) => {
  muted = m;
  if (m) stopSpeech();
};
export const isMuted = () => muted;

// One shared element for anything spoken or played, so lines never talk over each other.
let current: HTMLAudioElement | null = null;

export function stopSpeech() {
  if (current) {
    current.onended = null;
    current.onerror = null;
    current.pause();
    current = null;
  }
}

/** Play a file; `done` fires once when it ends, fails, or immediately when muted/missing. */
export function playUrl(url: string | undefined, done?: () => void) {
  stopSpeech();
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    done?.();
  };
  if (!url || muted) {
    finish();
    return;
  }
  const el = new Audio(url);
  current = el;
  el.onended = finish;
  el.onerror = finish;
  el.play().catch(finish);
}
