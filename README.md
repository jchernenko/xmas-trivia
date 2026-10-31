# Starter template

Claude Code starter for new projects. Click **Use this template** on GitHub to start a new repo.

## Starting a new project
1. Create a repo from this template.
2. Run `/ioco:spec` in Claude Code. It interviews you and writes `SPEC.md`, including the project type (mark throwaways as **Prototype** for lighter rules) and design direction.
3. Start a Claude Code session on the new repo and use plan mode:
   > Read SPEC.md and CLAUDE.md. Propose the project structure, DB schema, and build order. Don't write code yet.
4. Set up secrets in Infisical (see **Secrets** below).
5. Build a walking skeleton (frontend → API → DB → deployed on Railway), then one feature at a time with `/ioco:new-feature`.
6. After the first production deploy: set the Railway healthcheck path to `/api/health` and add the app to [site-monitor](https://github.com/iocodigital/site-monitor)'s `sites.json`.

## What's included
| File | Purpose |
| --- | --- |
| `CLAUDE.md` | Always-on rules and workflow; project-specific rules go at the bottom |
| `SPEC.md` | What this specific project is |
| `.claude/settings.json` | Loads the `ioco` plugin from [claude-toolkit](https://github.com/iocodigital/claude-toolkit), auto-allows routine commands, asks before `npm install`, blocks reading `.env` and printing Infisical secrets, formats files after edits |
| `.github/workflows/ci.yml` | Typecheck, lint, test, build, and `npm audit` on every push and PR (skips until a `package.json` exists) |
| `.github/dependabot.yml` | Weekly dependency update PRs |
| `.prettierrc`, `.prettierignore`, `.editorconfig` | Same formatting in every project (the format-on-edit hook uses Prettier once it's installed) |
| `.nvmrc` | Node 22, matching CI and Railway |

Skills, the code reviewer, the secret-check commit hook, and the architecture, security, design, AI and testing rules live in the **ioco plugin** in [iocodigital/claude-toolkit](https://github.com/iocodigital/claude-toolkit), so improvements reach every project. Claude Code registers it the first time you trust the folder; run `/plugin` to check it loaded.

## Secrets (Infisical)
All API keys and env vars live in [Infisical](https://app.infisical.com), not in `.env` files or host dashboards.

1. In Infisical, create a project named after the repo. Add secrets to `dev` and `prod`.
2. In the repo, run `infisical login` (once per machine), then `infisical init` and pick the project. Commit the generated `.infisical.json`: it holds only the project ID, no secrets.
3. Wrap the dev script so local runs get `dev` secrets:
   ```json
   "dev": "infisical run --env=dev -- <your dev command>"
   ```
4. In the Infisical project, go to **Integrations → Secret Syncs** and add a **Railway** sync (or Vercel) from `prod` to the service. Change a value in Infisical and check it appears on the host.
5. List every variable name (no values) in `.env.example` so the app's needs are documented.

Tips:
- No GitHub sync needed unless a GitHub Actions workflow needs secrets. If you add one, install the Infisical GitHub App on **only select repositories**.
- Rotate any key that was ever committed or pasted somewhere, and store only the new one.
- Claude is blocked from `infisical export` and `infisical secrets` so it can't print values.

## GitHub settings
**Already on account-wide** (Settings → Code security on your account, with auto-enable for new repos), so new repos get them automatically:
- Dependency graph, Dependabot alerts, Dependabot security updates, grouped security updates
- Push protection for yourself (public repos only)

On free GitHub, private repos get neither secret scanning push protection nor enforced branch rules. For private projects:
- Claude's commits are covered by the `ioco` plugin's secret-check hook.
- Commits you make by hand aren't scanned, so keep secrets in `.env`.
- CI still runs on every push and emails you when it fails; it just can't block merges.

**Optional, for public repos or a paid GitHub Team plan:** in **Settings → Rules → Rulesets**, add a branch ruleset for `main` that requires the **check** status check (from the CI workflow) and blocks force pushes. Add it after CI has run once, so the check shows up in the list. Worth it once you have collaborators or client repos.

## Keeping it current
- Improving how you build things (a skill, design or security rule)? Change it in **claude-toolkit**. Every project gets it.
- Improving repo files (CI, settings, `.gitignore`, the always-on rules)? Change it here. Only new projects get it.
