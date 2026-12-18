import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findMusicDir } from "./music-dir.mjs";

let dir, local, onedrive, shared;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "trivia-music-"));
  local = join(dir, "game", "music");
  onedrive = join(dir, "OneDrive");
  shared = join(onedrive, "Xmas Trivia Songs", "music");
  mkdirSync(onedrive);
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("findMusicDir", () => {
  it("uses MUSIC_DIR when it is set", () => {
    expect(findMusicDir({ MUSIC_DIR: "X:/tunes", OneDrive: onedrive }, local)).toBe("X:/tunes");
  });

  it("plays the OneDrive music folder when it has songs", () => {
    mkdirSync(shared, { recursive: true });
    writeFileSync(join(shared, "Jingle.mp3"), "x");
    expect(findMusicDir({ OneDrive: onedrive }, local)).toBe(shared);
  });

  it("falls back to the local music folder when OneDrive's has no songs", () => {
    mkdirSync(local, { recursive: true });
    writeFileSync(join(local, "Song.mp3"), "x");
    expect(findMusicDir({ OneDrive: onedrive }, local)).toBe(local);
  });

  it("creates the OneDrive music folder and uses it when neither has songs", () => {
    expect(findMusicDir({ OneDrive: onedrive }, local)).toBe(shared);
    expect(existsSync(shared)).toBe(true);
  });

  it("uses the local folder without OneDrive", () => {
    expect(findMusicDir({}, local)).toBe(local);
    expect(findMusicDir({ OneDrive: join(dir, "missing") }, local)).toBe(local);
  });
});
