// Kiosk server: serves the built game from dist/ and keeps scores on disk (data/state.json).
// Listens on 127.0.0.1 only, so nothing else on the network can reach it.
//   npm start            (builds, then runs this)
//   PORT=4173 DATA_DIR=./data node server/index.mjs
import { createServer as httpServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createStore, validEntry, validIds } from "./store.mjs";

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

export function createServer({ distDir, dataDir }) {
  const store = createStore(dataDir);
  const root = resolve(distDir);

  async function api(req, res, path) {
    // Every write must carry our custom header. A web page on another site can't add it without a
    // CORS preflight, which this server never approves, so only the game itself can write.
    if (req.method !== "GET" && req.headers["x-trivia"] !== "1")
      return send(res, 403, { error: "forbidden" });
    if (req.method === "GET" && path === "/api/state") return send(res, 200, store.get());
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
    let target = normalize(join(root, decodeURIComponent(path)));
    if (!target.startsWith(root)) return send(res, 403, { error: "forbidden" });
    if (!existsSync(target) || statSync(target).isDirectory()) target = join(root, "index.html");
    if (!existsSync(target)) return send(res, 500, { error: "Run npm run build first." });
    const type = TYPES[extname(target)] ?? "application/octet-stream";
    const cache = target.includes(`${root}/assets`)
      ? "public, max-age=31536000, immutable"
      : "no-cache";
    res.writeHead(200, { "content-type": type, "cache-control": cache });
    createReadStream(target).pipe(res);
  }

  return httpServer((req, res) => {
    const path = new URL(req.url ?? "/", "http://localhost").pathname;
    if (path.startsWith("/api/")) {
      api(req, res, path).catch(() => send(res, 500, { error: "server error" }));
    } else if (req.method === "GET" || req.method === "HEAD") {
      file(req, res, path);
    } else send(res, 405, { error: "method not allowed" });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const here = fileURLToPath(new URL("..", import.meta.url));
  const port = Number(process.env.PORT ?? 4173);
  const dataDir = process.env.DATA_DIR ?? join(here, "data");
  createServer({ distDir: join(here, "dist"), dataDir }).listen(port, "127.0.0.1", () => {
    console.log(`Trivia running at http://localhost:${port} (scores saved in ${dataDir})`);
  });
}
