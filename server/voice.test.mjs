import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createVoice, kindsFor } from "./voice.mjs";
import { createServer } from "./index.mjs";

const voices = { santa: "SANTA", elf: "ELF" };
let dir, calls;
const fakeFetch = async (url, init) => {
  calls.push({ url, text: JSON.parse(init.body).text });
  return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "voice-"));
  calls = [];
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("name voices", () => {
  it("records the right lines for a grown-up, with the name said properly", async () => {
    const v = createVoice({ dataDir: dir, apiKey: "k", voices, fetchImpl: fakeFetch });
    expect(v.request("MARY JO", { kids: false, naughty: false })).toBe(true);
    await v.idle();
    expect(calls).toHaveLength(kindsFor({ kids: false, naughty: false }).length);
    expect(calls.some((c) => c.text.includes("Mary Jo just took number one"))).toBe(true);
    expect(calls.some((c) => c.url.includes("/ELF?"))).toBe(true);
    const lines = v.list("MARY JO");
    expect(Object.keys(lines).sort()).toEqual(["callout", "champion-nice", "heckle-1", "heckle-2"]);
    expect(lines["heckle-1"]).toMatchObject({ speaker: "elf", url: "/voice/MARY_JO/heckle-1.mp3" });
  });
  it("kids get praise and the kids' champion line, never heckles", async () => {
    const v = createVoice({ dataDir: dir, apiKey: "k", voices, fetchImpl: fakeFetch });
    v.request("EMMA", { kids: true, naughty: true });
    await v.idle();
    expect(Object.keys(v.list("EMMA")).sort()).toEqual(["callout", "champion-kids", "kids-praise"]);
  });
  it("only records each line once", async () => {
    const v = createVoice({ dataDir: dir, apiKey: "k", voices, fetchImpl: fakeFetch });
    v.request("DAVE", { kids: false, naughty: false });
    v.request("DAVE", { kids: false, naughty: false });
    await v.idle();
    expect(calls).toHaveLength(4);
  });
  it("refuses rude or invalid names, and does nothing without a key", async () => {
    const v = createVoice({ dataDir: dir, apiKey: "k", voices, fetchImpl: fakeFetch });
    expect(v.request("BIG BUTTS", { kids: false, naughty: false })).toBe(false);
    expect(v.request("<script>", { kids: false, naughty: false })).toBe(false);
    const off = createVoice({ dataDir: dir, apiKey: undefined, voices, fetchImpl: fakeFetch });
    expect(off.enabled).toBe(false);
    expect(off.request("DAVE", { kids: false, naughty: false })).toBe(false);
    await v.idle();
    expect(calls).toHaveLength(0);
  });
  it("falls back quietly when ElevenLabs fails or is too slow", async () => {
    const failing = async () => new Response("nope", { status: 500 });
    const hanging = (url, init) =>
      new Promise((_, reject) =>
        init.signal.addEventListener("abort", () => reject(new Error("timeout"))),
      );
    for (const fetchImpl of [failing, hanging]) {
      const v = createVoice({ dataDir: dir, apiKey: "k", voices, fetchImpl, timeoutMs: 50 });
      v.request("SAM", { kids: false, naughty: false });
      await v.idle();
      expect(v.list("SAM")).toEqual({});
    }
  });
  it("only serves files it recorded", () => {
    const v = createVoice({ dataDir: dir, apiKey: "k", voices, fetchImpl: fakeFetch });
    expect(v.file("..", "state.json")).toBeNull();
    expect(v.file("DAVE", "../../state.json")).toBeNull();
  });
});

describe("voice endpoints", () => {
  it("queues names, lists lines, serves audio, and removing the last score forgets the name", async () => {
    const dist = join(dir, "dist");
    mkdirSync(dist);
    writeFileSync(join(dist, "index.html"), "x");
    const server = createServer({
      distDir: dist,
      dataDir: join(dir, "data"),
      voice: { apiKey: "k", voices, fetchImpl: fakeFetch },
    });
    await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
    const base = `http://127.0.0.1:${server.address().port}`;
    const H = { "content-type": "application/json", "x-trivia": "1" };
    const r = await fetch(base + "/api/voice/request", {
      method: "POST",
      headers: H,
      body: JSON.stringify({ name: "DAVE" }),
    });
    expect(r.status).toBe(202);
    await new Promise((ok) => setTimeout(ok, 50));
    const { lines } = await (await fetch(base + "/api/voice/DAVE")).json();
    expect(lines.callout.url).toBe("/voice/DAVE/callout.mp3");
    const audio = await fetch(base + lines.callout.url);
    expect(audio.headers.get("content-type")).toBe("audio/mpeg");
    const entry = {
      initials: "DAVE",
      category: "music",
      score: 100,
      correct: 1,
      at: 1_765_000_000_000,
    };
    await fetch(base + "/api/scores", {
      method: "POST",
      headers: H,
      body: JSON.stringify({ entry }),
    });
    await fetch(base + "/api/scores/remove", {
      method: "POST",
      headers: H,
      body: JSON.stringify({ entry }),
    });
    expect(existsSync(join(dir, "data", "voices", "DAVE"))).toBe(false);
    server.close();
  });
});
