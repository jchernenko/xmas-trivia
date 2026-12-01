import type { ScoreEntry } from "../types";

/**
 * Talks to the kiosk server (server/index.mjs), which keeps scores on disk so a browser crash,
 * closed window or reboot can't wipe them. Every call has a short timeout and returns null on any
 * failure: the game then carries on with the browser's own copy and syncs again on the next start.
 */
const HEADERS = { "content-type": "application/json", "x-trivia": "1" };
const TIMEOUT_MS = 3000;

export interface RemoteState {
  scores: ScoreEntry[];
  disabled: string[];
  recent: string[];
}

async function call<T>(path: string, method = "GET", body?: unknown): Promise<T | null> {
  try {
    const res = await fetch(path, {
      method,
      headers: HEADERS,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const fetchState = () => call<RemoteState>("/api/state");
export const postScore = (entry: ScoreEntry) =>
  call<{ scores: ScoreEntry[] }>("/api/scores", "POST", { entry });
export const removeRemoteScore = (entry: ScoreEntry) =>
  call<{ scores: ScoreEntry[] }>("/api/scores/remove", "POST", { entry });
export const resetRemoteScores = () => call("/api/scores/reset", "POST", {});
export const putDisabled = (ids: string[]) => call("/api/disabled", "PUT", { ids });
export const putRecent = (ids: string[]) => call("/api/recent", "PUT", { ids });
