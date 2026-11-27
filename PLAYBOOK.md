# Playbook: building features with Matt Pocock's skills

Plain-English guide for this repo. The skills live in `~/.claude/skills/`. Type each command in a Claude Code session.

## 1. Pick a starting point

| Situation | Command |
|---|---|
| Large new project, many open decisions | `/wayfinder` |
| Normal feature or change | `/grill-with-docs` |
| Bug, error, or slowdown | `/diagnosing-bugs` |
| Not sure | `/ask-matt` |

## 2. Standard flow

1. **Plan.** `/grill-with-docs` asks questions until the idea is clear and updates `GLOSSARY.md`. Save decisions as you go in `.scratch/<slug>/grill-log.md`.
2. **Spec.** `/to-spec` publishes the agreed plan as a GitHub issue.
3. **Tickets.** `/to-tickets` splits it into ordered child issues with dependencies.
4. **Build.** `/implement-spec` for several tickets, or `/implement` for one small ticket. Use `/tdd` for test-first work.
5. **Review.** `/code-review`, then `/pr`.
6. **Learn.** After a rough session, `/retro`.

## 3. Helpers

- `/wait-what`: explain something again in plain words.
- `/triage`: sort a backlog of issues.
- `/prototype`: try a UI or logic idea before building it.
- `/handoff`: pass context to another session or tool.

## 4. Rules

- No production code before the spec and tickets are agreed.
- No force-push, hard reset, or branch deletion without approval.
- Don't turn off permission or sandbox settings to make a skill run.
