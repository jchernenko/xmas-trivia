import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "./index.mjs";
import { createStore, validEntry } from "./store.mjs";

const entry = {
  initials: "JEF",
  category: "music",
  score: 1800,
  correct: 12,
  at: 1_765_000_000_000,
};
let dir, dist, server, base;

const req = (path, init = {}) =>
  fetch(base + path, {
    ...init,
    headers: { "content-type": "application/json", "x-trivia": "1", ...(init.headers ?? {}) },
  });

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "trivia-"));
  dist = join(dir, "dist");
  mkdirSync(dist);
  writeFileSync(join(dist, "index.html"), "<p>game</p>");
  server = createServer({ distDir: dist, dataDir: join(dir, "data") });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${server.address().port}`;
});
afterEach(() => {
  server.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("validEntry", () => {
  it("accepts a real score and rejects junk", () => {
    expect(validEntry(entry)).toEqual(entry);
    expect(validEntry({ ...entry, initials: "jef" })).toBeNull();
    expect(validEntry({ ...entry, initials: "MARY JO" })).toEqual({
      ...entry,
      initials: "MARY JO",
    });
    expect(validEntry({ ...entry, initials: "WAYTOOLONGNAME" })).toBeNull();
    expect(validEntry({ ...entry, initials: "<b>" })).toBeNull();
    expect(validEntry({ ...entry, category: "admin" })).toBeNull();
    expect(validEntry({ ...entry, score: 99999 })).toBeNull();
    expect(validEntry({ ...entry, score: 1.5 })).toBeNull();
    expect(validEntry(null)).toBeNull();
  });
});

describe("score server", () => {
  it("saves scores to disk and they survive a restart", async () => {
    expect(
      (await req("/api/scores", { method: "POST", body: JSON.stringify({ entry }) })).status,
    ).toBe(200);
    const again = createStore(join(dir, "data"));
    expect(again.get().scores).toEqual([entry]);
  });
  it("ignores a duplicate of the same score", async () => {
    await req("/api/scores", { method: "POST", body: JSON.stringify({ entry }) });
    const r = await (
      await req("/api/scores", { method: "POST", body: JSON.stringify({ entry }) })
    ).json();
    expect(r.scores).toHaveLength(1);
  });
  it("saves full names and can remove one score", async () => {
    const named = { ...entry, initials: "MARY JO" };
    await req("/api/scores", { method: "POST", body: JSON.stringify({ entry: named }) });
    await req("/api/scores", { method: "POST", body: JSON.stringify({ entry }) });
    const r = await (
      await req("/api/scores/remove", { method: "POST", body: JSON.stringify({ entry: named }) })
    ).json();
    expect(r.scores).toEqual([entry]);
    expect(createStore(join(dir, "data")).get().scores).toEqual([entry]);
  });
  it("refuses writes without the game's header", async () => {
    const r = await fetch(base + "/api/scores", {
      method: "POST",
      body: JSON.stringify({ entry }),
    });
    expect(r.status).toBe(403);
  });
  it("rejects bad scores", async () => {
    const r = await req("/api/scores", {
      method: "POST",
      body: JSON.stringify({ entry: { ...entry, score: -5 } }),
    });
    expect(r.status).toBe(400);
  });
  it("reset clears the board but keeps a dated backup file", async () => {
    await req("/api/scores", { method: "POST", body: JSON.stringify({ entry }) });
    await req("/api/scores/reset", { method: "POST", body: "{}" });
    expect((await (await req("/api/state")).json()).scores).toEqual([]);
    expect(readdirSync(join(dir, "data")).some((f) => f.startsWith("scores-reset-"))).toBe(true);
  });
  it("stores disabled and recent question ids", async () => {
    await req("/api/disabled", { method: "PUT", body: JSON.stringify({ ids: ["gen-001"] }) });
    await req("/api/recent", {
      method: "PUT",
      body: JSON.stringify({ ids: ["tv-002", "kl-010"] }),
    });
    const s = await (await req("/api/state")).json();
    expect(s.disabled).toEqual(["gen-001"]);
    expect(s.recent).toEqual(["tv-002", "kl-010"]);
  });
  it("falls back to the backup if the main file is corrupted", async () => {
    await req("/api/scores", { method: "POST", body: JSON.stringify({ entry }) });
    await req("/api/scores", {
      method: "POST",
      body: JSON.stringify({ entry: { ...entry, at: entry.at + 1 } }),
    });
    writeFileSync(join(dir, "data", "state.json"), "{not json");
    expect(createStore(join(dir, "data")).get().scores).toEqual([entry]);
  });
  it("serves the game and never files outside dist", async () => {
    expect(await (await fetch(base + "/")).text()).toContain("game");
    expect((await fetch(base + "/..%2f..%2fetc%2fpasswd")).status).toBe(403);
    // A sibling folder whose name merely starts with "dist" is outside too.
    mkdirSync(join(dir, "dist-secret"));
    writeFileSync(join(dir, "dist-secret", "x.txt"), "secret");
    const r = await fetch(base + "/..%2fdist-secret%2fx.txt");
    expect(r.status).toBe(403);
  });
});
