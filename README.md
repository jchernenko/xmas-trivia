# Starter template

Claude Code starter for new projects. Click **Use this template** on GitHub to start a new repo.

## Starting a new project
1. Create a repo from this template.
2. Fill in `SPEC.md` (or have Claude interview you and write it).
3. Start a Claude Code session on the new repo and use plan mode:
   > Read SPEC.md and CLAUDE.md. Propose the project structure, DB schema, and build order. Don't write code yet.
4. Build a walking skeleton (frontend → API → DB → deployed on Railway), then one feature at a time.

## What's included
| File | Purpose |
| --- | --- |
| `CLAUDE.md` | Stack, structure and rules Claude follows every session |
| `SPEC.md` | What this specific project is |
| `.claude/skills/new-feature` | `/new-feature <description>` builds a feature DB → API → UI |
| `.claude/skills/add-endpoint` | `/add-endpoint <description>` adds one API endpoint |
| `.claude/skills/deploy` | `/deploy` runs pre-flight checks and deploys to Railway (manual only) |
| `.claude/agents/code-reviewer.md` | Reviews changes before you commit |
| `.claude/settings.json` | Auto-allows routine commands, blocks reading `.env`, formats files after edits |

## Keeping it current
When you improve a rule or skill in a real project, copy it back here so future projects get it.
