// Kiosk server: serves the built game from dist/ and keeps scores on disk (data/state.json).
// Listens on 127.0.0.1 only, so nothing else on the network can reach it.
// Started by server/start.mjs (npm start).
import { createServer as httpServer } from "node:http";
import { createReadStream, existsSync, readdirSync, statSync } from "node:fs";
import { extname, isAbsolute, join, relative, resolve } from "node:path";
import { createStore, validEntry, validIds } from "./store.mjs";
import { createVoice } from "./voice.mjs";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};
const MAX_BODY = 64 * 1024;

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        fail(new Error("too large"));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        ok(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch (e) {
        fail(e);
      }
    });
    req.on("error", fail);
  });
}

const MUSIC_FILE = /^[^/\\]{1,200}\.(mp3|m4a|ogg|wav)$/i;
const MUSIC_TYPES = { ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wav": "audio/wav" };

export function createServer({ distDir, dataDir, musicDir, voice: voiceOptions = {} }) {
  const store = createStore(dataDir);
  const voice = createVoice({ dataDir, ...voiceOptions });
  const root = resolve(distDir);

  async function api(req, res, path) {
    // Every write must carry our custom header. A web page on another site can't add it without a
    // CORS preflight, which this server never approves, so only the game itself can write.
    if (req.method !== "GET" && req.headers["x-trivia"] !== "1")
      return send(res, 403, { error: "forbidden" });
    if (req.method === "GET" && path === "/api/state") return send(res, 200, store.get());
    if (req.method === "GET" && path === "/api/music") {
      // Whatever songs are in the music folder (not in Git): the scoreboard plays them shuffled.
      const tracks =
        musicDir && existsSync(musicDir)
          ? readdirSync(musicDir).filter((f) => MUSIC_FILE.test(f) && !f.startsWith("."))
          : [];
      return send(res, 200, { tracks });
    }
    if (req.method === "GET" && path.startsWith("/api/voice/")) {
      const name = decodeURIComponent(path.slice("/api/voice/".length));
      return send(res, 200, { enabled: voice.enabled, lines: voice.list(name) });
    }
    let body;
    try {
      body = await readJson(req);
    } catch {
      return send(res, 400, { error: "bad json" });
    }
    if (req.method === "POST" && path === "/api/scores") {
      const entry = validEntry(body.entry);
      if (!entry) return send(res, 400, { error: "bad score" });
      return send(res, 200, { scores: store.addScore(entry) });
    }
    if (req.method === "POST" && path === "/api/scores/remove") {
      const entry = validEntry(body.entry);
      if (!entry) return send(res, 400, { error: "bad score" });
      const scores = store.removeScore(entry);
      // A name with no scores left (e.g. a rude one) also loses its recordings.
      if (!scores.some((s) => s.initials === entry.initials)) voice.forget(entry.initials);
      return send(res, 200, { scores });
    }
    if (req.method === "POST" && path === "/api/voice/request") {
      const ok = voice.request(String(body.name ?? ""), { kids: !!body.kids, naughty: !!body.naughty });
      return send(res, ok ? 202 : 200, { queued: ok, enabled: voice.enabled });
    }
    if (req.method === "POST" && path === "/api/scores/reset") {
      store.resetScores();
      return send(res, 200, { scores: [] });
    }
    if (req.method === "PUT" && (path === "/api/disabled" || path === "/api/recent")) {
      const ids = validIds(body.ids);
      if (!ids) return send(res, 400, { error: "bad ids" });
      if (path === "/api/disabled") store.setDisabled(ids);
      else store.setRecent(ids);
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: "not found" });
  }

  function file(req, res, path) {
    let target;
    try {
      target = resolve(root, "." + decodeURIComponent(path));
    } catch {
      return send(res, 400, { error: "bad path" });
    }
    // Must stay inside dist/ (relative() catches ../ and look-alike sibling folders on any OS).
    const rel = relative(root, target);
    if (rel.startsWith("..") || isAbsolute(rel)) return send(res, 403, { error: "forbidden" });
    if (!existsSync(target) || statSync(target).isDirectory()) target = join(root, "index.html");
    if (!existsSync(target)) return send(res, 500, { error: "Run npm run build first." });
    const type = TYPES[extname(target)] ?? "application/octet-stream";
    const cache = rel.startsWith("assets") ? "public, max-age=31536000, immutable" : "no-cache";
    res.writeHead(200, { "content-type": type, "cache-control": cache });
    createReadStream(target).pipe(res);
  }

  return httpServer((req, res) => {
    const path = new URL(req.url ?? "/", "http://localhost").pathname;
    const musicFile = path.match(/^\/music\/([^/]+)$/);
    if (musicFile && req.method === "GET" && musicDir) {
      let name;
      try {
        name = decodeURIComponent(musicFile[1]);
      } catch {
        return send(res, 400, { error: "bad path" });
      }
      const p = join(musicDir, name);
      if (!MUSIC_FILE.test(name) || name.startsWith(".") || !existsSync(p)) {
        return send(res, 404, { error: "not found" });
      }
      res.writeHead(200, { "content-type": MUSIC_TYPES[extname(name).toLowerCase()], "cache-control": "no-cache" });
      return createReadStream(p).pipe(res);
    }
    const voiceFile = path.match(/^\/voice\/([^/]+)\/([^/]+)$/);
    if (voiceFile && req.method === "GET") {
      const p = voice.file(voiceFile[1], voiceFile[2]);
      if (!p) return send(res, 404, { error: "not found" });
      res.writeHead(200, { "content-type": "audio/mpeg", "cache-control": "no-cache" });
      return createReadStream(p).pipe(res);
    }
    if (path.startsWith("/api/")) {
      api(req, res, path).catch(() => send(res, 500, { error: "server error" }));
    } else if (req.method === "GET" || req.method === "HEAD") {
      file(req, res, path);
    } else send(res, 405, { error: "method not allowed" });
  });
}
