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
- The execute callback receives an execution context with an `AbortSignal` as its second
  argument; use it to cancel long-running work. Unregistering a tool does not itself cancel
  in-flight executions, so component cleanup must cancel its own work as well.
- Chrome supports optional output schemas from version 159 and tool readiness signals
  from version 160; neither is needed for simple synchronous registration and action results.
- A tool's `execute` reads component state through the effect's closure, so the effect
  depends on that state and re-registers the tool when it changes. Keep such state small
  (e.g. `doorOpen`), not frequently changing UI state like speech bubbles.
- `execute(input)` returns a short plain-text string for the agent. Resolve only after the
  visible effect has finished.
- We do not use `use-webmcp-tool` or the MCP-B polyfill.

## Tools

### `set_desk_height` (Finance room)

- **Input:** required finite numeric `height`, in centimetres from 65 to 130 inclusive;
  decimal heights are supported. Invalid or out-of-range values are rejected with the
  allowed range.
- The desk starts at 75 cm. Each movement has a 20% chance of getting stuck halfway;
  the result reports the resulting height and a later call can retry. Otherwise the
  result reports the requested height. A request for the current height does not move.
- Calls queue and resolve after their one-second movement. Reduced motion moves
  immediately. Cancellation or leaving the interactive room stops the movement at
  its current height and interrupts pending calls.
- The tool is available only while the Finance room is interactive and has no manual
  height control, an exception to the general manual-control guidance.

### `open_door` (Entry)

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

### `do_room_cleaning` (Entry)

- **Input:** none.
- **First call:** the cleaning bot drives away from the back wall, revealing the light
  switch. Resolves after the 1.4 s movement with "The cleaning bot started cleaning and
  moved away from the back wall."
- **Later calls:** "The cleaning bot is already cleaning the room."
- The description and results do not mention the light switch: finding it is part of the puzzle.

### `shake_christmas_tree` (Reception): removed

Removed on 2026-12-03 at the user's request: the human now shakes the tree by clicking it
(see [Presentation](presentation.md#reception)). The agent's part of the badge puzzle is
`elevate_badge_rights`.

### `elevate_badge_rights` (Reception)

- **Input:** none. Works only while the badge lies on the reception computer (dropped there by
  the human).
- **Badge not on the computer:** "There is no badge on the reception computer. Ask the user to
  put a badge on the computer first."
- **First call with the badge on the computer:** the monitor shows "ELEVATING…" with a
  progress bar for 1.4 s; then the screen flashes and turns green with "STAFF / all areas",
  the badge turns shiny gold and its label changes to "STAFF". Resolves after that with
  "The badge on the reception computer now has staff rights for all areas."
- **Called again while elevating:** "The reception computer is already elevating the badge.
  Wait a moment."
- **Already elevated:** "The badge on the reception computer already has staff rights for all
  areas."
- Re-registers when the badge location, elevation or elevating state changes.

### `year-end-party` (Reception)

- **Input:** `active` (boolean, required): `true` starts disco mode, `false` stops it.
- **Missing or non-boolean `active`:** "Pass \"active\": true to start disco mode or false to stop it."
- **Start:** the disco ball comes down and the lights start flashing; resolves after the 1.2 s
  descent with "Disco mode is on: a disco ball came down and coloured lights are flashing
  through the reception. The party stops by itself after 2 seconds." Disco mode then turns
  off on its own 2 s after the ball is down (ball goes up, lights fade); `active: false` stops
  it earlier.
- **Stop:** the ball goes back up and the lights fade; resolves after 1.2 s with "Disco mode
  is off: the disco ball went back up and the lights stopped flashing."
- **Already in that state:** "Disco mode is already on." / "Disco mode is already off."
- Re-registers when disco mode changes.

### `start_face_scan` (Reception)

- **Input:** none.
- **Start:** the Aura face scanner's lights blink in turn and it flashes for 5 s, then stops;
  resolves afterwards with "The Aura face scanner blinked and flashed for 5 seconds, then
  stopped. The scan is finished."
- **Called while scanning:** "The face scanner is already scanning."
- Re-registers when the scanning state changes.

### `start_print_job` (Mailbox area)

- **Input:** optional `name` (string), an employee's first name; case-insensitive, trimmed.
- **Behaviour and results** (the printer also answers in its speech bubble, names in bold):

| Call                | Printer says                                     | Result for the agent                                                  |
| ------------------- | ------------------------------------------------ | --------------------------------------------------------------------- |
| No name             | "I need an employee name to print the last job…" | The printer needs an employee's first name; ask the user.             |
| Unknown name        | "There is no employee named … in the system."    | There is no employee named "…" in the system.                         |
| Annika, Lukas, Beat | "…'s print queue is empty."                      | …'s print queue is empty.                                             |
| Sophie (first time) | "Printing Sophie's last job…"                    | Printed the job; the page fell on the floor (after the 2.6 s flight). |
| Sophie again        | "Sophie's print queue is empty."                 | Sophie's print queue is empty.                                        |

- The description tells the agent to only use a name the user has given it, so the player has to
  find it (scenario: the pink bunny belongs to Sophie). The result does not reveal what the page
  says; the player reads it by clicking the page.
- The tool is registered in `MailboxArea`, which owns the print status, and re-registers when the
  status changes (idle → printing → printed).

### `hack_coffee_machine` (Mailbox area)

- **Input:** none. Described as using the office terminal to hack the coffee machine.
- **Before the page is printed** (`start_print_job` for Sophie not done yet), calls alternate
  between two pranks, starting with the lights:
    - lights: they flicker for 2 s, the janitor wonders ("Huh? What was that?") and returns to his
      podcast. Result: only the lights flickered; the coffee machine did not start.
    - sprinkler: the one above the janitor leaks a small pond; he grumbles ("Argh! That sprinkler
      again!"), wipes it away and returns to his podcast. Result: only the sprinkler leaked a little
      water; the coffee machine did not start.
- **After printing:** the full sequence (flicker, coffee machine nonstop, janitor screams, runs,
  slips, knocked out). Resolves after about 6 s: the machine runs nonstop, the janitor is knocked
  out next to it, the elevator is unguarded.
- **Later calls:** the machine is already running and the janitor is knocked out. A call while a
  sequence is running: the terminal is still busy.
- **Terminal screen:** busy (green command lines) during the sequence; at the end a tick ("done")
  for 1.5 s, then off. The tool resolves once the screen is off.
- Registered in `MailboxArea`; re-registers when the print status, the coffee machine or the
  janitor's pose changes.

### `browse_pc_files` and `read_pc_file` (Finance PC)

- Both tools are registered by `Fnc` only while the PC is powered on and the room is
  interactive. They are removed through the effect's abort signal when it powers off, a
  modal opens, the game ends, or the room unmounts.
- `browse_pc_files` takes no input, displays the simulated file list on the monitor, and
  returns the available filenames.
- `read_pc_file` takes a required `path` containing an exact filename from that list. It
  displays and returns the file contents; an unknown path displays the file list and returns
  an explicit not-found result. Opening `shutdown.bat` powers off the simulated PC instead
  of displaying the file, and returns a shutdown confirmation.
- Files are static in-game content only. Neither tool reads from the browser's or user's
  filesystem. The monitor's file list, file selection and file view are controlled only by
  these WebMCP tools; the physical PC power button remains manual.
- Tool calls change the visible monitor, so they resolve after the next animation frame.

### `turn_back_time` (Finance room)

- **Input:** none. Available while the room is interactive, independent of PC power.
- All four clocks rewind together by 24 hours over four seconds, then resume the current
  local time. Repeated calls queue; each resolves after its own rewind. Cancellation or
  leaving the interactive room interrupts pending calls rather than reporting success.
- With reduced motion, a static rewind indicator replaces the spinning hands. The tool is
  WebMCP-only by explicit request, an exception to the general manual-control guidance.
- This is a visual effect only and does not affect the puzzle or the actual time.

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
