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

/** A line recorded live with a player's name (see server/voice.mjs). */
export interface NamedLine {
  speaker: "santa" | "elf";
  text: string;
  url: string;
}

/** Ask the kiosk server to record this player's name lines (in the background). */
export const requestVoice = (name: string, mode: { kids: boolean; naughty: boolean }) =>
  call("/api/voice/request", "POST", { name, ...mode });

/** Name lines recorded so far, by kind ("champion-nice", "heckle-1", "callout", ...). */
export async function fetchVoice(name: string): Promise<Record<string, NamedLine>> {
  const r = await call<{ lines: Record<string, NamedLine> }>(
    `/api/voice/${encodeURIComponent(name)}`,
  );
  return r?.lines ?? {};
}

/** Poll for one named line for up to `waitMs` (the server records it in a few seconds). */
export async function waitForVoice(
  name: string,
  kind: string,
  waitMs: number,
): Promise<NamedLine | null> {
  const until = Date.now() + waitMs;
  for (;;) {
    const line = (await fetchVoice(name))[kind];
    if (line) return line;
    if (Date.now() >= until) return null;
    await new Promise((ok) => setTimeout(ok, 500));
  }
}
