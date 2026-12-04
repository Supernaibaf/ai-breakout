# AI Breakout — Decision index

This is the entry point for accepted decisions, not a task log. Read [PLAN.md](PLAN.md)
for the overview and milestones and the [contributor rules](../CLAUDE.md) for mandatory
working rules. Follow the links below for the relevant decisions before implementation;
there is no need to load every topic for every task.

## Where to look

| Task                                              | Read                                                                                      |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Registering, changing or testing WebMCP tools     | [WebMCP](decisions/webmcp.md)                                                             |
| Page layout, the square, rooms, animations        | [Presentation](decisions/presentation.md)                                                 |
| Dependencies, build, lint, format, React Compiler | [Tooling](decisions/tooling.md) and `package.json`                                        |
| Planning a new milestone                          | [PLAN.md](PLAN.md#milestones) and [contributor rules](../CLAUDE.md#planning-and-approval) |

## Cross-cutting constraints

- Every tool call has a visible effect on the page. Manual controls are offered where
  specified; `turn_back_time` and `set_desk_height` are WebMCP-only by explicit request.
- The page works without WebMCP; it only reports that tools are unavailable.
- WebMCP is a draft API; pin assumptions to the documented browser version.

## Maintaining decisions

- Each topic states the decision, rationale and constraints. Add meaningful rationale
  near the relevant rule; link to code for detailed mechanisms.
- Keep one authoritative description of each rule. Other documents summarize or link
  rather than repeat a full specification.
- When related documentation disagrees, verify the implementation and accepted
  decisions; correct directly related stale text in the same change. Ask about
  unresolved conflicts instead of silently choosing a new rule.
- Label superseded decisions instead of deleting them when the history still matters.
  Implementation logs and test results belong in Git history, not current rules.
