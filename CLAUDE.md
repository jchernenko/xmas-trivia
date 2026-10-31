# Project rules

Read `SPEC.md` first. It describes what this project is (and its design direction, once agreed). If it's still the blank template, suggest running `/ioco:spec` before building anything. If its type is **Prototype**, the lighter rules in the plugin's skills apply.

How I build things (stack, structure, security, UI design, AI features) lives in the `ioco` plugin, loaded via `.claude/settings.json`. Its skills: `project-architecture`, `security-baseline`, `ui-design`, `ai-features`, `testing`, plus `/ioco:spec`, `/ioco:new-feature`, `/ioco:add-endpoint`, `/ioco:deploy`, `/ioco:launch-check` and the `code-reviewer` agent. If they aren't available, say so before starting work.

These are defaults. If the project or my request doesn't fit them, say so instead of forcing it. Project-specific rules go at the bottom of this file.

## Always
- **Auth is default-deny.** Every API route requires auth unless explicitly listed as public. Users can only read or change their own data.
- **Secrets:** live in Infisical (one project per app, `dev` and `prod` environments). Never commit them, never read or print `.env` contents or secret values (no `infisical export` / `infisical secrets`). Keep `.env.example` up to date with variable names only. The `dev` script runs through `infisical run --env=dev --`.
- **Database:** every schema change goes through a Drizzle migration. Never edit the DB by hand.
- **New packages:** say what it is and why before adding one, and check the name is real and widely used.
- **AI features:** model API keys stay server-side, every model call has a timeout and fallback, and model output never triggers privileged actions without validation.
- **UI:** propose a design direction and confirm it with me before building UI for a new project.

## Workflow
- Plan before coding anything non-trivial. Confirm the plan with me first.
- Build one feature at a time, end to end (DB → API → UI).
- After a feature works: run typecheck + tests, then suggest a commit.
- Use the `code-reviewer` agent before committing larger changes.
- Keep `README.md` current: what the app does, how to run it locally, env vars, how to deploy.
- When I correct you on something that would apply to other projects too (a convention, a mistake to avoid, a better way), say so and offer to add it to `iocodigital/claude-toolkit`.

## Project-specific
<!-- Add rules that apply only to this project. -->
