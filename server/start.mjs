// Starts the kiosk server.  npm start  (or: PORT=4173 DATA_DIR=./data node server/start.mjs)
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "./index.mjs";

const here = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.env.PORT ?? 4173);
const dataDir = process.env.DATA_DIR ?? join(here, "data");

createServer({ distDir: join(here, "dist"), dataDir }).listen(port, "127.0.0.1", () => {
  console.log(`Trivia running at http://localhost:${port}  (scores saved in ${dataDir})`);
  console.log("Leave this window open during the party. Press Ctrl+C to stop.");
});
