# Project defaults

Read `SPEC.md` first if it exists — it describes what this project is.
These are default conventions. If the project or my request doesn't fit them, say so instead of forcing it.

## Stack (which applies when)
- **API / backend:** TypeScript (strict) + Hono + PostgreSQL + Drizzle ORM + Zod. Hosted on Railway.
- **Frontend:** Vite + React + TypeScript + Tailwind + shadcn/ui + TanStack Query + React Router + React Hook Form/Zod.
- **Use Next.js instead** only if the project needs SEO/public pages or I ask for it. Then skip the separate backend.
- **Full-stack:** monorepo — `apps/api`, `apps/web`, `packages/shared`.

## Scale to the project
- Small project: start lean (routes, services, db). Add folders only when needed. No empty folders.
- Larger app: group by feature (`modules/<feature>/`) instead of one giant folder per layer.

## Backend structure (`apps/api` or root)
```
src/
  config/       env.ts (Zod-validated env vars), app config
  db/           schema.ts (Drizzle tables), index.ts (client)
  routes/       endpoint definitions only, no logic
  controllers/  parse request, call service, return response (merge into routes if trivial)
  services/     business logic, no HTTP/context objects
  middleware/   auth, error handling, logging
  validators/   Zod schemas for request input
  utils/        reusable helpers
  app.ts        Hono app setup
  server.ts     starts the server
drizzle/        generated migrations (commit these)
```

## Frontend structure (`apps/web` or root)
```
src/
  components/ui/  shadcn components (add via CLI, edit sparingly)
  components/     app-wide components (layout, nav)
  features/       one folder per feature: components, hooks, api calls
  pages/          route-level components, thin
  hooks/  lib/  types/
```

## Rules
- Every schema change goes through a Drizzle migration. Never edit the DB by hand.
- Central error handler. JSON responses: `{ success: true, data }` or `{ success: false, error }`.
- Fail fast at startup if required env vars are missing. Keep `.env.example` up to date.
- API reads port from `process.env.PORT` (Railway sets it).
- Frontend: no data fetching in `useEffect` — use TanStack Query. Handle loading, error, and empty states.
- Full-stack: shared Zod schemas/types live in `packages/shared`; use Hono's RPC client (`hc`) for typed API calls.
- Never commit secrets. Never read or print `.env` contents.
- Before adding a new npm package, say what it is and why. Check that the name is real and widely used (not a lookalike or a name you're unsure exists).

## Security baseline (build these in from the walking skeleton)
- **Auth is default-deny.** Every API route requires the auth middleware unless it is explicitly listed as public (e.g. `/health`, login, signup). Users can only read or change their own data; check ownership in the service, not just "is logged in".
- **Health route:** `GET /health` returns `{ success: true, data: { status: "ok" } }` without touching auth. `/deploy` uses it.
- **Rate limiting** on login, signup, password reset, and any public or AI-backed endpoint.
- **CORS** allows only the app's own origin(s), read from an env var. Never `*` on an API with auth.
- **Secure headers** via Hono's `secureHeaders()` middleware.
- **Logging:** one structured log line per request (method, path, status, duration, request id). Never log request bodies, passwords, tokens, or API keys.
- **Error tracking:** wire up Sentry (or similar) once the app is deployed somewhere real. DSN goes in env vars.
- **Errors to users** never include stack traces or internal messages in production.

## AI features (only when the app calls an LLM)
- Model API keys stay server-side. The frontend never calls the model provider directly.
- Remind me to set a spend limit and billing alert on the provider account before the first deploy.
- Every model call has a timeout and a fallback: a friendly error state in the UI, not a crash or endless spinner.
- Cap user input length and handle token-limit errors explicitly.
- Treat user text as untrusted inside prompts: keep instructions in the system prompt, never let model output trigger privileged actions (DB writes, emails, payments) without validation.
- Rate-limit AI endpoints per user.

## Design (avoid the "vibe-coded" look)
Before building UI for a new project, propose a short design direction (palette, type pairing, radius, tone of voice) based on SPEC.md and confirm it with me. Then follow it everywhere.
- **Customize shadcn.** Set the project's own colors, radius, and font in the theme tokens on day one. Never ship the default zinc/slate look untouched.
- **Spacing and type scale:** use Tailwind's scale consistently (pick a small set, e.g. 4/6/8/12/16/24) and no more than 4–5 text sizes. No one-off pixel values.
- **Contrast:** text meets WCAG AA in both light and dark mode. Dark mode means dark grey backgrounds with properly light text, not grey on grey.
- **Copy:** write specific, plain copy about what the app actually does for this user. No "Supercharge / Seamless / Unlock / Elevate / Revolutionize". No emojis in headings. Avoid em dashes in UI text.
- **Effects are opt-in, not default.** Don't add these unless I ask or the design direction calls for one on purpose: purple-to-blue gradients, gradient headline text, glassmorphism, grain over gradients, cursor-following glows, fade-in-on-scroll everywhere, colored-border cards, a pill badge above every hero headline.
- **Layout:** don't default to a row of 3 icon cards for features. Show the real product (screenshot, demo, example data) instead.
- **Hover/focus states** change something meaningful (color, background, underline), not just opacity. Visible focus rings for keyboard users.
- Lucide icons and Inter are fine as tools; just use icons sparingly and pick type deliberately per project rather than by default.

## Workflow
- Plan before coding anything non-trivial. Confirm the plan with me first.
- Build one feature at a time, end to end (DB → API → UI).
- After a feature works: run typecheck + tests, then suggest a commit.
- Use the `code-reviewer` agent before committing larger changes.
- Keep `README.md` current: what the app does, how to run it locally, env vars needed, how to deploy.
- Skills available: `/new-feature`, `/add-endpoint`, `/deploy`, `/launch-check` (before real users).
