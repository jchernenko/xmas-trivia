import { getVolume, isMuted, onSpeaking, onVolume } from "./media";

/**
 * Background music for the scoreboard and menus: the songs in the music folder, shuffled and
 * looped. Plays quietly, dips whenever Santa or MC Jingles talks, fades out when a game starts.
 * If there's no music folder (or no server), it simply stays silent.
 */
/** Background level: well under the voices (their full volume is 1). */
const MUSIC_LEVEL = 0.18;
const DUCKED = 0.3;

let el: HTMLAudioElement | null = null;
let playlist: string[] = [];
let index = 0;
let ducked = false;
let fade = 0;
let wanted = false;

/** Where the music was, so a page reload or kiosk restart carries on instead of starting the
 *  mix over from the top. Saved every few seconds and whenever it pauses. */
const SPOT_KEY = "xmas-trivia.music-spot";
interface Spot {
  track: string;
  time: number;
}
function saveSpot() {
  if (!el || !playlist.length) return;
  const track = playlist[(index - 1 + playlist.length) % playlist.length];
  try {
    localStorage.setItem(SPOT_KEY, JSON.stringify({ track, time: el.currentTime } satisfies Spot));
  } catch {
    /* storage full or blocked: just start from the top next time */
  }
}
function savedSpot(): Spot | null {
  try {
    const s = JSON.parse(localStorage.getItem(SPOT_KEY) ?? "null") as Spot | null;
    return s && typeof s.track === "string" && Number.isFinite(s.time) ? s : null;
  } catch {
    return null;
  }
}
window.setInterval(() => {
  if (el && !el.paused) saveSpot();
}, 5000);

const level = () => (isMuted() ? 0 : MUSIC_LEVEL * getVolume() * (ducked ? DUCKED : 1));
onVolume(() => {
  if (el && !fade) el.volume = level();
});
onSpeaking((on) => duckMusic(on));

/** Browsers block sound until the first tap (the kiosk's Edge is started with autoplay allowed).
 *  If play is refused, try again on the next tap. */
function play(a: HTMLAudioElement) {
  a.play().catch(() => {
    window.addEventListener(
      "pointerdown",
      () => {
        if (wanted && el === a && a.paused) a.play().catch(() => {});
      },
      { once: true },
    );
  });
}

async function loadPlaylist(): Promise<string[]> {
  try {
    const r = await fetch("/api/music", { signal: AbortSignal.timeout(3000) });
    const { tracks } = (await r.json()) as { tracks: string[] };
    const shuffled = [...tracks];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  } catch {
    return [];
  }
}

function playNext(resumeAt = 0) {
  if (!wanted || !playlist.length) return;
  const track = playlist[index % playlist.length];
  index++;
  if (el) {
    el.onpause = null; // moving on to the next song isn't a spot to come back to
    el.pause();
  }
  el = new Audio(`/music/${encodeURIComponent(track)}`);
  if (resumeAt > 0) el.currentTime = resumeAt;
  el.volume = level();
  el.onpause = saveSpot;
  el.onended = () => playNext();
  el.onerror = () => window.setTimeout(playNext, 1000);
  play(el);
}

export async function startMusic() {
  wanted = true;
  window.clearInterval(fade);
  fade = 0;
  if (el && !el.ended) {
    el.volume = level();
    if (el.paused) play(el);
    return;
  }
  if (!playlist.length) {
    playlist = await loadPlaylist();
    // First start since the page loaded: carry on from where the music was last time.
    const spot = savedSpot();
    const at = spot ? playlist.indexOf(spot.track) : -1;
    if (at >= 0) {
      index = at;
      return playNext(spot!.time);
    }
  }
  playNext();
}

/** Fade out over about a second (when a game starts). */
export function stopMusic() {
  wanted = false;
  const a = el;
  if (!a) return;
  window.clearInterval(fade);
  fade = window.setInterval(() => {
    a.volume = Math.max(0, a.volume - 0.05);
    if (a.volume <= 0.01) {
      window.clearInterval(fade);
      fade = 0;
      a.pause();
    }
  }, 50);
}

/** Drop the music under Santa and MC Jingles while they talk. */
export function duckMusic(on: boolean) {
  ducked = on;
  if (el && !fade) el.volume = level();
}

export const refreshMusicVolume = () => {
  if (el && !fade) el.volume = level();
};
