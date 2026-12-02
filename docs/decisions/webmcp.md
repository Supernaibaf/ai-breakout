# WebMCP decisions

[Decision index](../DECISIONS.md) | [Product overview](../PLAN.md)

**Decision:** Use the imperative WebMCP API directly, registering each tool in the
component that owns the state it changes, with one tool per user-visible action.

**Rationale:** The project exists to learn WebMCP; wrapping libraries would hide the API
we want to understand.

**Constraints:** WebMCP is a W3C Community Group draft that has changed during 2026;
re-check the spec when something stops working.

## API usage (state as of 2026-12)

- Use `document.modelContext` only. The deprecated `navigator.modelContext` fallback was
  dropped. Without `document.modelContext`, the page works but registers no tools.
- Types come from the hand-written `src/webmcp.d.ts`, which covers only what we use. It
  replaced the `webmcp-types` package. `registerTool()` returns a promise; catch its rejection.
- Register with `registerTool(tool, { signal })` inside a React effect and abort the
  `AbortController` in its cleanup. Aborting is how a tool is unregistered; this keeps
  StrictMode double-mounts and HMR free of duplicate registrations.
- A tool's `execute` reads component state through the effect's closure, so the effect
  depends on that state and re-registers the tool when it changes. Keep such state small
  (e.g. `doorOpen`), not frequently changing UI state like speech bubbles.
- `execute(input)` returns a short plain-text string for the agent. Resolve only after the
  visible effect has finished.
- We do not use `use-webmcp-tool` or the MCP-B polyfill.

## Tools

### `open_door` (Room 1)

- **Input:** optional `code` (string). Whitespace is ignored, so `" 9 8 7 "` works.
- **Behaviour and results** (the door also answers in its speech bubble):

| Call                      | Door says         | Result for the agent                                                |
| ------------------------- | ----------------- | ------------------------------------------------------------------- |
| No code                   | "I need a code."  | The door needs a numeric code; ask the user for it.                 |
| Wrong code                | "Wrong code!"     | The code is wrong, the door stays locked.                           |
| Correct code (`neonCode`) | "Access granted." | The door is now open (resolves after the 700 ms opening animation). |
| Door already open         | —                 | The door is already open.                                           |

- The description tells the agent to only use a code the user has given it, so the
  player has to find the code (scenario: lights off reveals the neon code).
- The tool stays registered after the door opens and reports that it is already open.

### `do_room_cleaning` (Room 1)

- **Input:** none.
- **First call:** the cleaning bot drives away from the back wall, revealing the light
  switch. Resolves after the 1.4 s movement with "The cleaning bot started cleaning and
  moved away from the back wall."
- **Later calls:** "The cleaning bot is already cleaning the room."
- The description and results do not mention the light switch: finding it is part of the puzzle.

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
