# WebMCP decisions

[Decision index](../DECISIONS.md) | [Product overview](../PLAN.md)

**Decision:** Use the imperative WebMCP API directly through a small own React hook,
with one tool per user-visible action.

**Rationale:** The project exists to learn WebMCP; wrapping libraries would hide the API
we want to understand.

**Constraints:** WebMCP is a W3C Community Group draft that has changed during 2026;
re-check the spec when something stops working.

## API usage (state as of 2026-12)

- Feature-detect `document.modelContext ?? navigator.modelContext`. The API moved to
  `document`; `navigator.modelContext` is deprecated since Chrome 150 but still present.
  Without either, the page shows that tools are unavailable.
- Register with `registerTool(tool, { signal })`. There is no `unregisterTool()`:
  unregister by aborting the `AbortController` whose signal was passed.
  `provideContext()` / `clearContext()` were removed from the spec.
- Register in a React effect and abort in its cleanup, so StrictMode double-mounts and
  HMR never leave duplicate registrations.
- `execute(input, { signal })` returns a short plain-text string describing what happened.
  Resolve only after the visible effect has finished; honour `signal` to cancel.
- TypeScript types come from `webmcp-types` (recommended by Chrome's docs); fall back to
  a hand-written declaration file if it does not match the API we use.
- We do not use `use-webmcp-tool` or the MCP-B polyfill.

## Tools

### `bounce_square`

- **Title:** Bounce the square.
- **Input:** none (`{ type: 'object', properties: {} }`); always exactly 3 bounces.
- **Annotations:** `readOnlyHint: false`.
- **Result:** `'The square bounced 3 times.'` after the animation has finished.
- **Concurrency:** calls are queued. A call made while the square is bouncing waits for
  the current bounce to finish, then runs. Two quick calls produce 6 bounces in sequence.
  The manual Bounce button shares the same queue.

## Testing

- Target browser: Chrome 158 (arm64) with `chrome://flags/#enable-webmcp-testing`
  enabled. `http://localhost` is a secure context, so no origin-trial token is needed
  for local development.
- List tools from DevTools with `await document.modelContext.getTools()`.
- Call tools with the **Model Context Tool Inspector** extension; prompting a model
  through it needs a Gemini API key.

## Sources

- [WebMCP spec (W3C CG draft)](https://webmachinelearning.github.io/webmcp/)
- [Chrome: WebMCP](https://developer.chrome.com/docs/ai/webmcp)
