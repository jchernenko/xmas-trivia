import { getVolume, isMuted, onVolume } from "./media";

/**
 * Background music for the scoreboard: the songs in the kiosk's `music` folder, shuffled and
 * looped. Plays quietly under everything, dips while MC Jingles heckles, fades out when a game
 * starts. If there's no music folder (or no server), it simply stays silent.
 */
const MUSIC_LEVEL = 0.35;
const DUCKED = 0.3;

let el: HTMLAudioElement | null = null;
let playlist: string[] = [];
let index = 0;
let ducked = false;
let fade = 0;
let wanted = false;

const level = () => (isMuted() ? 0 : MUSIC_LEVEL * getVolume() * (ducked ? DUCKED : 1));
onVolume(() => {
  if (el && !fade) el.volume = level();
});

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

function playNext() {
  if (!wanted || !playlist.length) return;
  const track = playlist[index % playlist.length];
  index++;
  el?.pause();
  el = new Audio(`/music/${encodeURIComponent(track)}`);
  el.volume = level();
  el.onended = playNext;
  el.onerror = () => window.setTimeout(playNext, 1000);
  el.play().catch(() => {});
}

export async function startMusic() {
  wanted = true;
  window.clearInterval(fade);
  fade = 0;
  if (el && !el.ended) {
    el.volume = level();
    if (el.paused) el.play().catch(() => {});
    return;
  }
  if (!playlist.length) playlist = await loadPlaylist();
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

/** Drop the music under MC Jingles while he talks. */
export function duckMusic(on: boolean) {
  ducked = on;
  if (el && !fade) el.volume = level();
}

export const refreshMusicVolume = () => {
  if (el && !fade) el.volume = level();
};
