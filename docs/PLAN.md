# AI Breakout — Plan

Hackathon playground for [WebMCP](https://webmachinelearning.github.io/webmcp/): a web
page that exposes its own functionality as tools a browser agent can call.

This is the product/architecture overview and milestone list, not a detailed rules
catalogue. Read the relevant topics through the [decision index](DECISIONS.md) before
implementation, and follow the [contributor rules](../CLAUDE.md) for approval.

## Goal

Learn how WebMCP works by building small, observable interactions: every tool call
should produce a visible effect on the page so it is obvious what the agent did.

## Milestones

| #   | Milestone                                                                      | Status           |
| --- | ------------------------------------------------------------------------------ | ---------------- |
| 1   | [Bouncing square](#1-bouncing-square)                                          | proposed         |
| 2   | [Entry design](#2-entry-design)                                                | done             |
| 3   | [Talking door](#3-talking-door)                                                | done             |
| 4   | [Door code tool](#4-door-code-tool)                                            | done             |
| 5   | [Cleaning bot](#5-cleaning-bot)                                                | done             |
| 6   | [Light switch](#6-light-switch)                                                | done             |
| 7   | [Light through the door](#7-light-through-the-door)                            | done             |
| 8   | [Reception design](#8-reception-design)                                        | done             |
| 9   | [Reception badge puzzle](#9-reception-badge-puzzle)                            | superseded by 11 |
| 10  | [Reception decorations and lights](#10-reception-decorations-and-lights)       | done             |
| 11  | [Reception interactions](#11-reception-interactions)                           | done             |
| 12  | [Reception glass doors and staircase](#12-reception-glass-doors-and-staircase) | done             |
| 13  | [Reception disco mode](#13-reception-disco-mode)                               | done             |
| 14  | [Reception face scanner](#14-reception-face-scanner)                           | done             |
| 15  | [Mailbox area design](#15-mailbox-area-design)                                 | done             |
| 16  | [Entry to reception](#16-entry-to-reception)                                   | done             |
| 17  | [Reception to mailbox area](#17-reception-to-mailbox-area)                     | done             |
| 18  | [Home screen](#18-home-screen)                                                 | done             |
| 19  | [Mailbox owners](#19-mailbox-owners)                                           | done             |
| 20  | [Printer print job](#20-printer-print-job)                                     | done             |
| 21  | [Janitor's podcast](#21-janitors-podcast)                                      | done             |
| 22  | [Coffee machine hack](#22-coffee-machine-hack)                                 | done             |
| 23  | [Elevator to the 2nd floor](#23-elevator-to-the-2nd-floor)                     | done             |
| 24  | [Finance & Controlling room](#24-finance--controlling-room)                    | done             |
| 25  | [Finance PC power](#25-finance-pc-power)                                       | done             |
| 26  | [Finance PC files and safe clue](#26-finance-pc-files-and-safe-clue)           | done             |
| 27  | [Simulated shutdown file](#27-simulated-shutdown-file)                         | done             |
| 28  | [Finance world clocks](#28-finance-world-clocks)                               | done             |
| 29  | [Finance room lights](#29-finance-room-lights)                                 | done             |
| 30  | [App-managed end room](#30-app-managed-end-room)                               | done             |
| 31  | [Money rain on win screen](#31-money-rain-on-win-screen)                       | done             |
| 32  | [Finance standing desk](#32-finance-standing-desk)                             | done             |
| 33  | [Finance rolling office chair](#33-finance-rolling-office-chair)               | done             |
| 34  | [Mailbox area to Finance](#34-mailbox-area-to-finance)                         | done             |
| 35  | [Collecting the EBIT bag](#35-collecting-the-ebit-bag)                         | approved         |
| 36  | [Hover highlight](#36-hover-highlight)                                         | done             |
| 37  | [No walk-through from the entry](#37-no-walk-through-from-the-entry)           | done             |
| 38  | [Entry without logo](#38-entry-without-logo)                                   | done             |

Statuses: `proposed` → `approved` → `done` (see [contributor rules](../CLAUDE.md#planning-and-approval)).

### 1. Bouncing square

A page shows a 2D square resting on a floor and exposes one WebMCP tool,
`bounce_square`, which makes the square jump/bounce 3 times.

- A status line shows whether WebMCP is available and the last tool invocation.
- A **Bounce** button triggers the same action, for testing without an agent.
- Tool contract, queueing and testing: [WebMCP](decisions/webmcp.md),
  animation: [Presentation](decisions/presentation.md).

**Verification:**

1. `pnpm lint`, `pnpm format:check`, `pnpm build` pass.
2. Page and Bounce button checked in a browser.
3. In Chrome 158 with WebMCP enabled:
    - `await document.modelContext.getTools()` in DevTools lists `bounce_square`.
    - Calling it from the Model Context Tool Inspector bounces the square 3 times and returns the result text.
    - Two quick calls bounce 6 times in sequence.

### 2. Entry design

First escape-room screen ([scenario](../scenario1.md#room1)), design only: no game logic
and no WebMCP tools yet. Requested directly by the user from whiteboard sketches.

- Full-screen, hand-drawn room: back wall with a door and knob; light switch
  left of the door; wall lamp on the left wall.
- A context hint in the bottom-right corner: "You are a burglar breaking into XYZ office."
  (changed in [milestone 38](#38-entry-without-logo)).
- Layout: [Presentation](decisions/presentation.md#entry).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass.

### 3. Talking door

First entry interaction ([scenario](../scenario1.md#room1)): clicking the door makes it
answer in a speech bubble: "You can't unlock electronic locks." No WebMCP tools yet.
Requested and approved directly by the user.

- Clicking the door (or Enter/Space when focused) shows the bubble; it hides after 4 s,
  and clicking again replays it.
- The door's speech state and timer live in `Entry`.
- Bubble design: [Presentation](decisions/presentation.md#speech-bubbles).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; click, keyboard,
4 s timeout and phone width checked in a browser.

### 4. Door code tool

The agent opens the entry door with the WebMCP tool `open_door` and a code the user tells
it ([scenario](../scenario1.md#room1)). Requested and approved directly by the user.

- Without a code the door asks for one; a wrong code is refused; the correct code
  (`neonCode`) swings the door open, revealing a dark doorway.
- Clicking the open door: "The door is open."
- Tool contract: [WebMCP](decisions/webmcp.md#open_door-entry).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; with a stand-in
`document.modelContext`: all four tool results, door speech, the opening animation and
exactly one active registration checked in a browser. Real agent check in Chrome pending.

### 5. Cleaning bot

An upright cleaning bot stands on the floor in front of the light switch and hides it. The
WebMCP tool `do_room_cleaning` makes it drive away, revealing the switch, which makes
turning off the lights harder to discover. Requested and approved directly by the user.

- Tool contract: [WebMCP](decisions/webmcp.md#do_room_cleaning-entry),
  drawing and movement: [Presentation](decisions/presentation.md#entry).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; with a stand-in
`document.modelContext`: tool results, the bot's movement revealing the switch and one
active registration per tool checked in a browser. Real agent check in Chrome pending.

### 6. Light switch

Clicking the light switch toggles the lights: off darkens the room and reveals the neon
door code. The switch can only be used once the cleaning bot has moved away. No WebMCP
tool: the human operates the switch. Requested directly by the user.

- Layout and accessibility: [Presentation](decisions/presentation.md#entry).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass.

### 7. Light through the door

When the door opens, light from the room behind it falls through the doorway onto the floor,
in step with the door animation, to emphasise the movement when the lights are off.
Requested directly by the user.

- Layout: [Presentation](decisions/presentation.md#entry).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass.

### 8. Reception design

Second room, design only: the Zelkea reception, drawn from a photo of the real one. No logic,
not linked to the entry; preview with `/#reception` (reload after changing the hash).
Requested directly by the user.

- Round reception desk (corrugated-metal front) under a glowing ring chandelier, steel roof
  trusses with skylights, pendant lamps, gallery with railing, plants, sofa corner.
- On the desk: reception PC (monitor + keyboard), badge encoder pad.
  Black office door with a badge reader on the dark back wall.
- No context hint (removed in milestone 10).
- Layout: [Presentation](decisions/presentation.md#reception).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; `/` still shows the entry.

### 9. Reception badge puzzle

**Superseded by [milestone 11](#11-reception-interactions)** (simpler flow, no PIN).

Elevate a guest badge. Each player holds half of the key: only the human can take the badge,
read its ID and find the PIN; only the agent can use the reception PC.

1. **Guest badge:** clicking the badge tray takes a guest badge; an inventory slot shows it
   with its ID (e.g. `G-0427`), visible only to the human.
2. **Door says no:** clicking the badge reader says "Access denied" (no badge) or "Guest
   badge: lobby only"; the red LED blinks.
3. **Reception PC (agent only):** clicking the monitor says "Locked. Remote admin only."
   WebMCP tool `read_reception_pc` returns "Badge admin. Enter admin PIN to change a badge's
   access level."
4. **Find the PIN (human):** clicking the keyboard lifts it and reveals a sticky note with
   the PIN.
5. **Elevate:** WebMCP tool `elevate_badge({ badgeId, pin, level })`; the agent gets the ID
   and PIN only from the human. Wrong ID or PIN shows an error on the monitor; success turns
   the badge into "Staff · all areas" and the encoder pad blinks green.
6. **Exit:** clicking the badge reader with the elevated badge turns the LED green and opens
   the office door (later: leads to the FNC room).

Optional extras: a security camera the agent must loop first; laser beams.

**Open questions:** where the guest badges go now that the badge tray is removed, room order (reception between the entry and the FNC room?), how the human
inventory looks.

### 10. Reception decorations and lights

From more photos of the reception. Requested directly by the user.

- Removed: the bottom-right hint, the Advent wreath with its candles and column, the
  small potted plant (its place is taken by a Christmas tree), and the low white side counter
  on the left of the desk together with the guest-badge tray on it.
- Added: a clear box of Sugus on the counter, two decorated Christmas trees (purple and
  white baubles, fairy lights, silver presents), a wooden table with sample products
  (bottom right) and a small square Zelkea logo above the office door.
- Two wall switches left of the badge reader: room lighting and Christmas-tree lighting.
- Everything stays in `src/reception/Reception.tsx`; no shared code changed (hackathon,
  avoid refactorings that conflict with other branches).
- Layout: [Presentation](decisions/presentation.md#reception).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass.

### 11. Reception interactions

Makes the reception playable. Requested directly by the user; open questions answered by the
user (2026-12-03).

- The room starts dark (room lights off, tree lights on).
- Clicking the Sugus box drops a Sugus to the floor; clicking the sample products toggles them
  on (screens on, lights blinking).
- Clicking the big left tree shakes it, a little harder with each click; the third click
  knocks the purple visitor badge hidden in it to the floor. (Was the WebMCP tool
  `shake_christmas_tree` until 2026-12-03; replaced by clicks at the user's request.)
- The badge is dragged and dropped (pointer only). Clicking the office door (or its badge
  reader): "Find the visitor badge to open me." Dropping the badge on the door: "Elevate my
  rights on the computer." Dropping it on the reception computer places it there.
- WebMCP `elevate_badge_rights` gives the badge on the computer staff rights (it turns shiny gold and its label changes to STAFF).
- Dropping the elevated badge on the door: "Access granted. You're in!"; the double door opens
  onto a lit room and the reader turns green.
- Tool contracts: [WebMCP](decisions/webmcp.md#elevate_badge_rights-reception);
  layout: [Presentation](decisions/presentation.md#reception).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass. Browser and real agent
check in Chrome pending.

### 12. Reception glass doors and staircase

Requested directly by the user from a photo of the real entrance (2026-12-03).

- The black double door becomes a black-framed automatic glass sliding door; a dim corridor
  with a pinboard shows through the glass. Opening slides the panes apart and the lit corridor
  and floor beam fade in.
- A black steel staircase with a landing right above the door: one flight down to the floor
  on the right (behind the right Christmas tree), one flight up off the top.
- The Zelkea logo moves to the wall left of the door to make room for the landing.
- Puzzle, door messages and WebMCP tools unchanged.

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass. Browser check pending.

### 13. Reception disco mode

Requested directly by the user (2026-12-03).

- WebMCP `year_end_party` starts disco mode, which stops by itself 2 seconds after the disco
  ball is down.
- On: a mirror ball comes down from the ceiling under the chandelier and spins; coloured beams
  sweep the room, mirror-ball spots twinkle and the room is washed in cycling colours. Off: the
  ball goes back up and the lights fade out. During the party the room lights go dark and the
  Christmas trees blink; afterwards both return to their switch states.
- Not part of the badge puzzle; just for fun.
- Tool contract: [WebMCP](decisions/webmcp.md#year_end_party-reception).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass. Browser and real agent
check in Chrome pending.

### 14. Reception face scanner

Requested directly by the user from a product photo (2026-12-03).

- An Aura face scanner (black face with a copper rim, a ring of light and camera modules,
  white stand) on a small wooden side table in the bottom-left corner, in front of the sofa.
- WebMCP `start_face_scan` makes its lights blink in turn and flash for 5 seconds, then stop.
- Not part of the badge puzzle yet.
- Tool contract: [WebMCP](decisions/webmcp.md#start_face_scan-reception).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass. Browser and real agent
check in Chrome pending.

### 15. Mailbox area design

Third room, design only: the mailbox area ([scenario](../scenario1.md#mailbox-room)), drawn
from a whiteboard sketch. No logic, not linked to the other rooms; preview with
`/#mailbox-area` (reload after changing the hash). Requested directly by the user.

- Deep perspective room (14 m) styled after photos of the real office: open ceiling (wood
  slats, steel beams, a round sprinkler pipe with dry sprinkler heads, pendant lights), white
  walls with the purple Zelkea logo on the left, oak floor.
- Foreground, fronts in one line: terminal (monitor on a desk) against the left wall,
  multifunction printer with an open scanner lid, and the white mailbox shelf (4 × 3 slots with
  name tags, a parcel and a note marked "XXX", above 2 package cells with a big pink
  bunny and a big box).
- The left front part of the ceiling is open, revealing the first floor: glass rooms along its
  left side behind an aisle with a railing (standing on a strip of ceiling along the left wall),
  the railing around the opening, the IT desk drawers and round disc lamps.
- Pendant lamps under the ceiling on the left.
- Right: a plant shelf on the right wall, then the glass elevator tower (its cabin waiting
  upstairs, out of sight) passing up through a hole in the ceiling, with the janitor
  (mop and bucket) in front of its doors; behind it a stairwell going
  down with a black bar fence. Far right corner: another plant shelf on the right wall and an
  open door to a dark room on the back wall. Far back: coffee machine with white shell chairs
  around a small table.
- Hint: "You reached the mailbox area. The janitor is guarding the elevator."
- Layout: [Presentation](decisions/presentation.md#mailbox-area).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; `/#mailbox-area`
checked in a browser.

### 16. Entry to reception

Requested directly by the user (2026-12-03).

- As soon as the entry door has opened (`open_door`), the player walks through by
  themselves: after a 0.6 s pause to let the light fall in, the room zooms into the doorway
  (1.1 s) while the warm light behind the door fills the screen, then the reception fades in
  (0.9 s). No click needed.
- The URL becomes `#reception` (replaced, no new history entry), so a reload stays in the
  reception; `/#reception` still opens it directly.
- Reduced motion: no zoom or fade, the room switches at once.
- The walk-through was removed again by [milestone 37](#37-no-walk-through-from-the-entry).
- The entry's right wall gets a large Zelkea logo like the reception's, in true perspective
  (lettering included). Removed again by [milestone 38](#38-entry-without-logo).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass. Browser check pending.

### 17. Reception to mailbox area

Requested directly by the user (2026-12-03).

- Once the reception's glass doors have opened (elevated badge dropped on them, "Access
  granted. You're in!"), the player walks through by themselves after a 1.2 s pause: the
  reception zooms into the glass doors (1.1 s) while their warm light fills the screen, then
  the mailbox area fades in (0.9 s) with its hint. Same animation as entry → reception.
- The URL becomes `#mailbox-area` (replaced), so a reload stays there; `/#mailbox-area` still
  opens it directly. Reduced motion: the room switches at once.
- `MailboxArea.tsx` is unchanged; its hint stays in `App` as before.

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass. Browser check pending.

### 18. Home screen

Requested directly by the user (2026-12-03); rewritten as a loading screen the same day.

- The game starts on a loading screen before the entry: Zelkea's main entrance drawn in the
  rooms' style with a burglar running in, pulsing like a heartbeat, with flickering police
  lights and a big gradient logotype.
- No loading tips for now; a small line at the bottom left says whether WebMCP is detected and
  links the Chrome setup steps and the extension if not. Without WebMCP there is no play button (the AI is needed).
- A short loading spinner turns into **PLAY**, which opens the entry (URL `#entry`, replaced)
  with a fade-in. `/#entry` opens the entry directly; no hash opens the home screen. No WebMCP
  tools on this screen.
- Layout: [Presentation](decisions/presentation.md#home-screen).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass. Browser check pending.

### 19. Mailbox owners

First mailbox-area interaction: each mail item in the shelf belongs to a colleague. Clicking it
(or Enter/Space when focused) shows a speech bubble with whom it belongs to, on the item's own
side. Requested and approved directly by the user. No WebMCP tools yet.

- Owners, first names only: a parcel for Annika, the small "XXX" note for Lukas, the big parcel for Beat, and the pink bunny for Sophie. The bunny's name-revealing puzzle
  from the scenario comes later.
- Bubble: [Presentation](decisions/presentation.md#mailbox-area).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; every item's bubble,
keyboard (Enter), bubble position and 4 s timeout checked in a browser.

### 20. Printer print job

The printer next to the mail shelf ([scenario](../scenario1.md#mailbox-room)): clicking it hints
that it needs an employee name to print the last job in the queue. The agent passes a name with
the WebMCP tool `start_print_job`. Requested and approved directly by the user.

- Known employees (case-insensitive): Annika, Lukas, Beat and Sophie. Any other name: no such
  employee in the system. Annika, Lukas and Beat: their queue is empty.
- Sophie: the printer prints her page, which comes out of the output slot and flutters to the
  floor in front of the printer. Clicking the page shows "F&C room: 2nd floor"; it shows a small
  floor plan with the F&C room crossed in red. Afterwards her queue is empty too.
- The tool's answer does not reveal the page's content: the player has to read it.
- Tool contract: [WebMCP](decisions/webmcp.md#start_print_job-mailbox-area); drawing and
  animation: [Presentation](decisions/presentation.md#mailbox-area).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; with a stand-in
`document.modelContext`: all name cases, the printer bubble, the flight (frames sampled), the page
on the floor and its bubble, and one active registration checked in a browser. Real agent check in
Chrome pending.

### 21. Janitor's podcast

The janitor is lost in his favourite true-crime podcast, "Break-In Bites", about burglars who look a
lot like the player. Requested and approved directly by the user.

- He nods along (eyes closed, grinning) with sound waves pulsing from his earbuds.
- Clicking him shows the next podcast snippet in a bubble above him, cycling through four:
  the episode intro, burglars asking an AI to open doors, hiding behind a robot vacuum, and the
  janitor not noticing a thing.
- Drawing and animation: [Presentation](decisions/presentation.md#mailbox-area).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; the four snippets cycle on
click and the nod runs, checked in a browser.

### 22. Coffee machine hack

The agent distracts the janitor ([scenario](../scenario1.md#mailbox-room)) with the WebMCP tool
`hack_system`, run through the terminal. Requested and approved directly by the user.

- Before Sophie's page is printed, the hack takes turns between two pranks:
    - the lights flicker for 2 s and come back; the janitor looks around ("Huh? What was that?") and
      goes back to his podcast;
    - the sprinkler above the janitor (on a branch pipe) leaks a small water pond; he frowns up at it
      ("Argh! That sprinkler again!"), wipes the pond away with his mop and goes back to his podcast.
- After printing: the lights flicker (alternate pendants out of step, the room dimming), the coffee
  machine goes crazy (shakes, steams, pours coffee into a spreading puddle), the janitor turns to
  the back, screams "AAAH! My coffee machine!!", runs to it with his mop, slips at the puddle and
  lies knocked out with stars circling his head. The machine keeps running; the elevator is free.
- While hacking, the terminal's screen shows green command lines; when the hack is done it shows a
  green tick with "done", then switches off so the burglar leaves no trace.
- Tool contract: [WebMCP](decisions/webmcp.md#hack_system-mailbox-area); drawing and
  animation: [Presentation](decisions/presentation.md#mailbox-area).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; with a stand-in
`document.modelContext`: both paths, repeated calls, the janitor's poses, puddle, stars and the
terminal screen checked in a browser. Real agent check in Chrome pending.

### 23. Elevator to the 2nd floor

Once the janitor is knocked out, the burglar can take the elevator. Requested and approved directly
by the user.

- The cabin waits upstairs, so the tube is empty at first. Before the hack the elevator is not
  clickable.
- After the hack (janitor knocked out) the elevator is clickable (mouse, Enter/Space). Clicking it
  brings the cabin down through the ceiling (2.2 s), the doors slide open showing the lit cabin
  (0.9 s), and the elevator says "Going to the **2nd floor**". It then takes the player to Finance
  ([milestone 34](#34-mailbox-area-to-finance)).
- Drawing and animation: [Presentation](decisions/presentation.md#mailbox-area).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; with a stand-in
`document.modelContext`: not clickable before the hack, then the ride down, the open doors and the
bubble checked in a browser.

### 24. Finance & Controlling room

Preview at `/#fnc`, styled like the reception and reached from the mailbox area's elevator
([milestone 34](#34-mailbox-area-to-finance)). The room has a whiteboard showing `🧑‍💻 + 📈 + 🧮 = success` on the left, a central
white sit-stand desk with a PC and monitor, and a safe and exit door on the right.

- The safe has a visible keypad and opens with the four-digit clue from the PC.
- Clicking the EBIT money bag in the open safe collects it (removes it from the safe).
- Clicking the exit door asks whether the player really wants to leave. Choosing Yes causes
  a loss; choosing No keeps the player in the room. If the EBIT was collected, the door
  instead ends the run with a win ("You successfully stole the EBIT") without confirmation.
- The door has an exit symbol above it. It has no WebMCP tool or badge requirement.
- Visual and interaction decisions: [Presentation](decisions/presentation.md#finance--controlling).

**Verification:** `pnpm lint`, `pnpm format:check`, and `pnpm build` pass; check the `/#fnc`
preview, keypad behavior, and both exit-confirmation choices.

### 25. Finance PC power

Add a power button to the PC in the Finance & Controlling room. The PC starts off with a
black screen; pressing the button turns it on and shows a blinking cursor. Pressing it again
turns it off. The button lights up while the PC is on and is keyboard accessible.

- Interaction decision: [Presentation](decisions/presentation.md#finance--controlling).

**Verification:** `pnpm lint`, `pnpm format:check`, and `pnpm build` pass; check the initial
screen, power toggle, blinking cursor and keyboard interaction in the `/#fnc` preview.

### 26. Finance PC files and safe clue

When powered on, the PC offers a simulated file browser controlled only through the
`browse_pc_files` and `read_pc_file` WebMCP tools; the physical power button remains manual.
Tool calls show their results on the PC monitor; both tools are registered only while the PC
is on and the room is interactive. The `way_to_success.txt` clue file maps 🧑‍💻 to 1573,
📈 to 251, and 🧮 to 4357; their sum, `6181`, opens the safe. It also has
decoy emoji-value pairs that are not on the whiteboard. Other files are distractions,
including a joke and clearly fictional leadership salaries. No real files are accessed.

- Interaction and file content decisions: [Presentation](decisions/presentation.md#finance--controlling)
  and [WebMCP](decisions/webmcp.md#browse_pc_files-and-read_pc_file-finance-pc).

**Verification:** Run `pnpm lint`, `pnpm format:check`, and `pnpm build`; check WebMCP
browsing and reading, the manual power button, safe code `6181`, unknown filenames, and tool
registration/cleanup in Chrome with WebMCP enabled.

### 27. Simulated shutdown file

Add `shutdown.bat` to the Finance PC's simulated file list. Opening it powers off the
simulated PC and resets its monitor view; it must not execute a command or affect the
visitor's real computer.

**Verification:** `pnpm lint` and `pnpm build` pass; changed files pass formatting checks.
The file appears in manual and agent browsing, and opening it powers off the simulated PC.

### 28. Finance world clocks

Four labelled analog clocks on the Finance room's back wall show live local times in Zurich,
Sofia, London, and Hong Kong. The WebMCP-only `turn_back_time` tool rewinds their hands by
24 hours over four seconds; calls queue and do not change the puzzle or actual time.

- Visual and accessibility decisions: [Presentation](decisions/presentation.md#finance--controlling).
- Tool contract and manual-control exception: [WebMCP](decisions/webmcp.md#turn_back_time-finance-room).

**Verification:** `pnpm lint` and `pnpm build` pass; changed code and decision files pass
formatting checks. The full `pnpm format:check` reports pre-existing formatting issues in
`docs/PLAN.md`, `scenario1.md`, and `src/entry/Entry.tsx`. Checked `/#fnc` clocks,
daylight-saving transitions, rewind queue, reduced motion, native WebMCP registration and
execution, cancellation and cleanup, and existing room interactions in Chrome.

### 29. Finance room lights

Add a manual light switch to the Finance room, with the same click and keyboard interaction
as the reception switch. The room starts lit. Turning the lights off darkens the room while
the clock hands and exit sign remain illuminated; when the PC is on, its screen and power
button light remain illuminated too. Turning the lights on restores the room lighting.
Preserve existing room interactions and clock behavior.

- Visual and interaction decisions: [Presentation](decisions/presentation.md#finance--controlling).

**Verification:** `pnpm lint` and `pnpm build` pass; changed code and decision files pass
formatting checks. The full `pnpm format:check` reports pre-existing formatting issues in
`docs/PLAN.md`, `scenario1.md`, and `src/entry/Entry.tsx`. Checked both light states,
keyboard operation, illuminated hands and exit sign, PC and exit interactions, and clock
rewind across a light toggle in headless Chrome with a stand-in WebMCP implementation.

### 30. App-managed end room

Move the existing win/loss screen out of the Finance room into a separate room managed by
`App`. Preserve the existing outcomes, appearance, and exit-confirmation behavior: leaving
with the EBIT wins, while confirming an exit without it loses.

- The end room is transient, without a direct outcome URL; reloading returns to the
  Finance room. See [Presentation](decisions/presentation.md#end-room).

**Verification:** Checked both outcomes, exit cancellation, reloads, the unchanged hash,
and Finance tool cleanup with a WebMCP stand-in in headless Chrome. `pnpm lint` and
`pnpm build` pass; `pnpm format:check` reports pre-existing formatting issues in
`docs/PLAN.md` and `scenario1.md`.

### 31. Money rain on win screen

Add a celebratory shower of stylized banknotes falling and fluttering across the win screen.
Keep the effect limited to the won outcome, preserve readable status text, and honor reduced
motion by showing the money without animation.

- Visual decisions: [Presentation](decisions/presentation.md#end-room).

**Verification:** `pnpm lint` and `pnpm build` pass. `pnpm format:check` reports the
pre-existing issues in `docs/PLAN.md` and `scenario1.md`; the changed source files pass
formatting checks.

### 32. Finance standing desk

Add a WebMCP-only tool to set the Finance room's sit-stand desk to a requested height.
The desk and the equipment on it visibly move together; the tool remains unavailable
when the room is not interactive. The height is specified in centimetres, with limits
of 65–130 cm. Out-of-range requests are rejected and report the allowed range.

Each movement has an approximately 20% chance of getting stuck partway; a later tool
call can retry.

Start at 75 cm; accept finite decimal heights; animate movements
and resolve after movement finishes; queue concurrent requests. A stuck movement stops
halfway and reports the resulting height. Respect reduced motion and preserve the PC's
manual power control and illuminated appearance in the dark.

- Interaction and tool decisions: [Presentation](decisions/presentation.md#finance--controlling)
  and [WebMCP](decisions/webmcp.md#set_desk_height-finance-room).

**Verification:** `pnpm lint` and `pnpm build` pass; `pnpm format:check` reports
pre-existing formatting issues in `docs/PLAN.md` and `scenario1.md`. Checked native
registration and execution in Chrome 158, and exercised limits, stuck/retry, movement,
PC lighting, queueing, cancellation, modal cleanup and reduced motion with a WebMCP
stand-in in headless Chrome.

### 33. Finance rolling office chair

Add a decorative office chair in front of the Finance desk, drawn from the user's
reference photo in the room's hand-drawn style: blue padded seat, tall dark back,
armrests and a silver five-spoke base with black casters.

- Clicking it (or Enter/Space) spins the seat, back and armrests around the stem while
  the whole chair rolls randomly left or right, independently of the standing desk.
- It may roll off screen; it has no puzzle role and no WebMCP tool.
- Respect reduced motion and preserve access to the PC, safe and exit.

**Verification:** `pnpm lint` and `pnpm build` pass; changed source and decision files
pass formatting checks. `pnpm format:check` reports pre-existing formatting issues in
`docs/PLAN.md` and `scenario1.md`. Checked placement, both rolling directions, upper-chair
spin, real pointer and keyboard input, reduced motion, off-screen tab order and existing
PC/light/exit interactions in headless Chrome.

### 34. Mailbox area to Finance

After the unguarded elevator is clicked and its cabin arrives and doors open, automatically
transition to Finance & Controlling using the existing room-transition pattern.

- Pause briefly for the elevator's announcement, then zoom into its open doorway while
  warm light fills the screen; fade in the Finance room and its hint.
- Replace the URL hash with `#fnc`, preserving direct room previews and reload behavior.
- Respect reduced motion by skipping the transition animation.
- Preserve the existing janitor prerequisite and elevator interaction.
- Transition decision: [Presentation](decisions/presentation.md#mailbox-area).

**Verification:** `pnpm lint` and `pnpm build` pass; `pnpm format:check` reports the
pre-existing formatting issues in `docs/PLAN.md`. Checked the elevator prerequisite,
opening, repeated input, transition, hash, reload, tool cleanup and reduced motion in
headless Chrome with a WebMCP stand-in.

### 35. Collecting the EBIT bag

Animate the EBIT bag out of the open safe when it is collected. Afterwards, show a
burglar's hand holding the bag at the bottom left of the screen for the remainder of
the Finance room.

- Match the room's hand-drawn style and keep other controls accessible.
- Respect reduced motion and preserve keyboard collection and the existing win behavior.

**Verification:** `pnpm lint`, `pnpm format:check`, and `pnpm build`; check collection,
the held bag, reduced motion, room controls, lighting, and the win outcome in a browser.

### 36. Hover highlight

Every clickable object in every room shows the amber outline it already had for keyboard focus
also on mouse hover. Requested and approved directly by the user.

- Same style in all rooms (Entry door and light switch, Reception's clickable areas, the mailbox
  area's `Clickable`s, the Finance room's buttons and office chair); disabled buttons show none.
- Decision: [Presentation](decisions/presentation.md#entry) (replaces "no hover highlight").

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; the generated
`group-hover` rule checked in the browser. Hovering with a real mouse still to be checked.

### 37. No walk-through from the entry

Requested and approved directly by the user. Replaces the walk-through of
[milestone 16](#16-entry-to-reception).

- Once the entry's door has opened, the room stays as it is: no zoom into the doorway, no light
  filling the screen, no switch to the reception. The door stays open and still answers "The door
  is open." when clicked.
- The reception is still reached from the home screen (PLAY) or `/#reception`.

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; with a stand-in
`document.modelContext`, `open_door` with the right code leaves the open entry on screen (still
`#entry` 3.5 s later), checked in a browser.

### 38. Entry without logo

Requested and approved directly by the user.

- The Zelkea logo on the entry's right wall is removed (with its perspective helpers); the wall
  is plain again.
- The entry's hint now reads "You are a burglar breaking into XYZ office."

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; checked in a browser.

## Architecture

| Area                | Responsibility                                                                    |
| ------------------- | --------------------------------------------------------------------------------- |
| `src/App.tsx`       | Current room, transitions, and transient end outcome; hashes open a room directly |
| `src/home/`         | Loading screen: drawn entrance, WebMCP status, start button                       |
| `src/square/`       | The square and its animations                                                     |
| `src/drawing/`      | Shared hand-drawn style (ink, SVG filters) and the context hint                   |
| `src/entry/`        | Entry drawing and speech bubbles                                                  |
| `src/reception/`    | Reception drawing, interactions and its WebMCP tools                              |
| `src/mailbox-area/` | Mailbox area drawing                                                              |
| `src/fnc/`          | Finance & Controlling room and its local interactions                             |
| `src/end/`          | Win/loss end room                                                                 |
| `src/webmcp/`       | WebMCP feature detection and the tool-registration hook                           |

Client-only: no backend, router or state library. Planned structure; created by milestone 1.

## Development and validation

- React 19 with React Compiler, Vite, Tailwind CSS v4, TypeScript, pnpm.
  `package.json` is authoritative for dependencies and scripts.
- Lint with oxlint, format with oxfmt; see [Tooling](decisions/tooling.md).
- Use the smallest relevant checks, plus lint/format/build for code changes.
