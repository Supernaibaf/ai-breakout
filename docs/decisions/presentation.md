# Presentation decisions

[Decision index](../DECISIONS.md) | [Product overview](../PLAN.md)

**Decision:** A minimal, single-page UI where each agent action is clearly visible.

**Rationale:** The page is a test bench for WebMCP; the observer must see immediately
what a tool call did.

**Constraints:** Style with Tailwind utilities; animate without extra dependencies.

## Page

- A square resting on a floor line, centred on the page.
- A status line: whether WebMCP is available and the last tool invocation and its source
  (agent or button).
- A **Bounce** button that runs the same action as the `bounce_square` tool.

## Bounce animation

- Web Animations API (`element.animate`); the returned promise tells the tool when the
  animation has finished.
- 3 hops of decreasing height with a squash on landing.
- An aborted tool signal cancels the running animation.

## Room 1

- Hand-drawn style (no comic styling, no halftone): dark ink lines over soft colour
  washes on off-white paper; lines and washes are wobbled by SVG displacement filters.
- One full-screen SVG in a 1600×1000 viewBox with `preserveAspectRatio="xMidYMid meet"`:
  every object stays visible at any window size (e.g. with DevTools docked). Walls, floor
  and ceiling extend far beyond the viewBox, so extra space shows more room, not bars.
- No hints or labels in the room itself. One context hint for the current room/step sits
  in the bottom-right corner.
- Lights off darkens the room and reveals the neon door code on the left wall
  (`lightsOn` prop, currently always on).
