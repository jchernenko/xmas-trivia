// Where the scoreboard music comes from: MUSIC_DIR if set, else the shared OneDrive folder
// (OneDrive\Xmas Trivia Songs\music, next to the song clips) so every computer gets the same
// songs, else the game's own music folder.
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const FOLDER = "Xmas Trivia Songs";
const MUSIC = /\.(mp3|m4a|ogg|wav)$/i;

const hasMusic = (dir) => {
  try {
    return readdirSync(dir).some((f) => MUSIC.test(f) && !f.startsWith("."));
  } catch {
    return false;
  }
};

/** The OneDrive folder wins when it has songs; otherwise local music; with neither, OneDrive's
 *  (created, so there's somewhere to drop songs). */
export function findMusicDir(env, localDir) {
  if (env.MUSIC_DIR) return env.MUSIC_DIR;
  const od = [env.OneDrive, env.OneDriveConsumer, env.OneDriveCommercial]
    .filter(Boolean)
    .find((d) => existsSync(d));
  if (!od) return localDir;
  const shared = join(od, FOLDER, "music");
  if (hasMusic(shared)) return shared;
  if (hasMusic(localDir)) return localDir;
  try {
    mkdirSync(shared, { recursive: true });
    return shared;
  } catch {
    return localDir;
  }
}
