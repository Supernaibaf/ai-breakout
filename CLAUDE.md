# AI Breakout contributor rules

## Repository context and new chats

- Before implementation, read the relevant sections of `docs/PLAN.md` and use the
  task-to-document table in `docs/DECISIONS.md` to read the relevant topic files in
  `docs/decisions/` for accepted decisions. Do this in new chats too; do not assume
  these documents were loaded or retained from a previous conversation.
- Keep this file as the contributor rules, `docs/PLAN.md` as the product/architecture
  overview and milestone list, and `docs/DECISIONS.md` as the navigation hub for
  accepted decisions and their reasoning in `docs/decisions/`. Update the relevant
  documents when a change affects their content; avoid duplicating whole documents here.
- When a task exposes inconsistent or outdated documentation, verify the intended
  behavior against the implementation and accepted decisions. Correct directly related
  documentation in the same change. Do not silently choose between conflicting
  decisions; ask for clarification when the conflict remains.
- Conversation history does not carry into a new chat. Use any supplied handoff for
  unfinished work and approval status, and verify it against the repository. If
  required context is missing, ask for it rather than assuming prior decisions or approval.

## Planning and approval

- New features start as a milestone in `docs/PLAN.md` with status `proposed`. Open
  questions are presented to the user; their answers are recorded as decisions in
  `docs/decisions/` before implementation.
- Do not start implementing a milestone until the user explicitly approves it
  (status `approved`). Answering open questions is not by itself approval to implement.
- Mark the milestone `done` once it is implemented and verified, and record any
  decision that changed during implementation.
- Do not commit or push unless the user asks. Approval of a plan is not permission to commit.

## WebMCP

- WebMCP is an evolving draft. Before changing tool registration, check the current
  spec/Chrome docs against [WebMCP decisions](docs/decisions/webmcp.md) and update that
  file when the API has moved.

## Validation

- Run `pnpm lint`, `pnpm format:check` and `pnpm build` for code changes.
- The built-in browser pane does not prove WebMCP behavior; agent-facing tool checks
  need Chrome with WebMCP enabled (see [WebMCP decisions](docs/decisions/webmcp.md#testing)).
