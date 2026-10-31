# Starter template

Claude Code starter for new projects. Click **Use this template** on GitHub to start a new repo.

## Starting a new project
1. Create a repo from this template.
2. Fill in `SPEC.md` (or have Claude interview you and write it).
3. Start a Claude Code session on the new repo and use plan mode:
   > Read SPEC.md and CLAUDE.md. Propose the project structure, DB schema, and build order. Don't write code yet.
4. Build a walking skeleton (frontend → API → DB → deployed on Railway), then one feature at a time with `/ioco:new-feature`.

## What's included
| File | Purpose |
| --- | --- |
| `CLAUDE.md` | Always-on rules and workflow; project-specific rules go at the bottom |
| `SPEC.md` | What this specific project is |
| `.claude/settings.json` | Loads the `ioco` plugin from [claude-toolkit](https://github.com/iocodigital/claude-toolkit), auto-allows routine commands, asks before `npm install`, blocks reading `.env`, formats files after edits |
| `.github/workflows/ci.yml` | Typecheck, lint, test, build, and `npm audit` on every push and PR (skips until a `package.json` exists) |
| `.github/dependabot.yml` | Weekly dependency update PRs |

Skills, the code reviewer, and the architecture, security, design and AI rules live in the **ioco plugin** in [iocodigital/claude-toolkit](https://github.com/iocodigital/claude-toolkit), so improvements reach every project. Claude Code registers it the first time you trust the folder; run `/plugin` to check it loaded.

## One-time GitHub settings for each new repo
Templates don't copy repo settings, so turn these on in **Settings → Code security**:
- Secret scanning and **push protection** (blocks commits containing API keys)
- Dependabot alerts and security updates

## Keeping it current
- Improving how you build things (a skill, design or security rule)? Change it in **claude-toolkit**. Every project gets it.
- Improving repo files (CI, settings, `.gitignore`, the always-on rules)? Change it here. Only new projects get it.
