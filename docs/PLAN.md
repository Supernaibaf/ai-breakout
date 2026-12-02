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

| #   | Milestone                                           | Status   |
| --- | --------------------------------------------------- | -------- |
| 1   | [Bouncing square](#1-bouncing-square)               | proposed |
| 2   | [Room 1 design](#2-room-1-design)                   | done     |
| 3   | [Talking door](#3-talking-door)                     | done     |
| 4   | [Door code tool](#4-door-code-tool)                 | done     |
| 5   | [Cleaning bot](#5-cleaning-bot)                     | done     |
| 6   | [Light switch](#6-light-switch)                     | done     |
| 7   | [Light through the door](#7-light-through-the-door) | done     |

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

### 2. Room 1 design

First escape-room screen ([scenario](../scenario1.md#room1)), design only: no game logic
and no WebMCP tools yet. Requested directly by the user from whiteboard sketches.

- Full-screen, hand-drawn room: back wall with a door and knob; light switch
  left of the door; wall lamp on the left wall.
- A context hint in the bottom-right corner: "You are a burglar breaking into Zühlke."
- Layout: [Presentation](decisions/presentation.md#room-1).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass.

### 3. Talking door

First Room 1 interaction ([scenario](../scenario1.md#room1)): clicking the door makes it
answer in a speech bubble: "You can't unlock electronic locks." No WebMCP tools yet.
Requested and approved directly by the user.

- Clicking the door (or Enter/Space when focused) shows the bubble; it hides after 4 s,
  and clicking again replays it.
- The door's speech state and timer live in `Room1`.
- Bubble design: [Presentation](decisions/presentation.md#speech-bubbles).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; click, keyboard,
4 s timeout and phone width checked in a browser.

### 4. Door code tool

The agent opens the Room 1 door with the WebMCP tool `open_door` and a code the user tells
it ([scenario](../scenario1.md#room1)). Requested and approved directly by the user.

- Without a code the door asks for one; a wrong code is refused; the correct code
  (`neonCode`) swings the door open, revealing a dark doorway.
- Clicking the open door: "The door is open."
- Tool contract: [WebMCP](decisions/webmcp.md#open_door-room-1).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; with a stand-in
`document.modelContext`: all four tool results, door speech, the opening animation and
exactly one active registration checked in a browser. Real agent check in Chrome pending.

### 5. Cleaning bot

An upright cleaning bot stands on the floor in front of the light switch and hides it. The
WebMCP tool `do_room_cleaning` makes it drive away, revealing the switch, which makes
turning off the lights harder to discover. Requested and approved directly by the user.

- Tool contract: [WebMCP](decisions/webmcp.md#do_room_cleaning-room-1),
  drawing and movement: [Presentation](decisions/presentation.md#room-1).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass; with a stand-in
`document.modelContext`: tool results, the bot's movement revealing the switch and one
active registration per tool checked in a browser. Real agent check in Chrome pending.

### 6. Light switch

Clicking the light switch toggles the lights: off darkens the room and reveals the neon
door code. The switch can only be used once the cleaning bot has moved away. No WebMCP
tool: the human operates the switch. Requested directly by the user.

- Layout and accessibility: [Presentation](decisions/presentation.md#room-1).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass.

### 7. Light through the door

When the door opens, light from the room behind it falls through the doorway onto the floor,
in step with the door animation, to emphasise the movement when the lights are off.
Requested directly by the user.

- Layout: [Presentation](decisions/presentation.md#room-1).

**Verification:** `pnpm lint`, `pnpm format:check`, `pnpm build` pass.

## Architecture

| Area          | Responsibility                                          |
| ------------- | ------------------------------------------------------- |
| `src/App.tsx` | Page composition                                        |
| `src/square/` | The square and its animations                           |
| `src/room1/`  | Room 1 drawing, speech bubbles and the context hint     |
| `src/webmcp/` | WebMCP feature detection and the tool-registration hook |

Client-only: no backend, router or state library. Planned structure; created by milestone 1.

## Development and validation

- React 19 with React Compiler, Vite, Tailwind CSS v4, TypeScript, pnpm.
  `package.json` is authoritative for dependencies and scripts.
- Lint with oxlint, format with oxfmt; see [Tooling](decisions/tooling.md).
- Use the smallest relevant checks, plus lint/format/build for code changes.
