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

## Entry

- Hand-drawn style (no comic styling, no halftone): dark ink lines over soft colour
  washes on off-white paper; lines and washes are wobbled by SVG displacement filters.
- One full-screen SVG in a 1600×1000 viewBox with `preserveAspectRatio="xMidYMid meet"`:
  every object stays visible at any window size (e.g. with DevTools docked). Walls, floor
  and ceiling extend far beyond the viewBox, so extra space shows more room, not bars.
- No hints or labels in the room itself. One context hint for the current room/step sits
  in the bottom-right corner.
- Lights off darkens the room and reveals the neon door code on the left wall. Clicking the
  light switch (or Enter/Space when focused) toggles the lights; it starts on.
- The switch is only reachable once the cleaning bot has driven away: until then the bot,
  drawn on top, blocks clicks and the switch is out of the tab order (`tabIndex=-1`,
  `aria-hidden`). The dark overlay ignores pointer events, so the switch also works in the dark.
- `Entry` owns its own interaction state (the door's speech, its timer, whether the door
  is open and whether the lights are on) and registers the WebMCP tools that change it; `App` only composes the page.
  The neon code is still a prop.
- Clickable objects have an invisible hit area, `role="button"`, keyboard support
  (Enter/Space) and a pointer cursor, but no hover highlight (no hints in the room).
  Exception: keyboard focus (`:focus-visible`) shows an amber marker-style outline around
  the object, so keyboard users can see where they are. Mouse clicks do not show it.
  Overlays such as the darkness layer use `pointer-events: none` so they never block clicks.
- The door's hinge is on the right (knob on the left). Opening squeezes the panel towards
  the hinge (`scaleX`, 700 ms) and reveals the lit room behind it: a warm glow fills the
  uncovered doorway and a beam spreads across the floor, both growing in step with the panel.
  They are drawn above the dark overlay, so the effect is strongest with the lights off.
- An upright cleaning bot (white body, visor, antenna, mop on its left side) stands on the
  floor in front of the light switch and hides it. `do_room_cleaning` moves it forward and
  left across the floor (translate plus slight scale, 1.4 s), revealing the switch. It is
  drawn after the switch and has no click interaction.
- With the lights off, the bot's eyes glow cyan: a copy of the eyes is drawn above the dark
  overlay with the same transform as the bot, so it follows the bot's movement.

## Speech bubbles

- Objects talk through a comic-style speech bubble drawn in the room's hand-drawn style:
  paper fill, ink outline wobbled by the `hand-drawn` filter, text in Patrick Hand left unfiltered
  so it stays readable. The tail points at the speaking object.
- SVG text does not wrap; bubble text is word-wrapped at about 18 characters per line.
- A bubble pops in (scale from the tail tip; skipped with reduced motion), stays 4 s, then
  disappears. Speaking again restarts the timer and replays the pop.
- Bubbles render above the darkness layer and sit in an `aria-live` region, so screen
  readers announce them.

## Shared drawing style

- `src/drawing/sketch.tsx` holds the ink colour and the shared SVG filters (`hand-drawn`,
  `wash`, `soft-light`, `neon-glow`); each room renders `<SketchDefs />` once and keeps its
  room-specific gradients in its own `<defs>`. Only one room is on screen at a time, so the
  filter ids do not clash.
- `src/drawing/Hint.tsx` is the bottom-right context hint (used by the entry).

## Reception

- Drawn from a photo of the real reception, in the entry room's style. One-point perspective with
  the vanishing point at (800, 470); ceiling meets the back wall at y 230, floor at y 640.
  Wall, floor and ceiling washes extend far beyond the viewBox like in the entry.
- Objects that a later puzzle will use are separate components: `ReceptionPc`,
  `GlassDoor`, `BadgeReader`.
- Decorations: Sugus box on the counter, two Christmas trees, sample-product table bottom
  right, square Zühlke logo on the wall left of the office door. No context hint in this room.
- Two wall switches (room lighting, Christmas-tree lighting) with the same
  click/keyboard/focus behaviour as the entry's light switch. The room starts dark (room
  lights off, tree lights on). Room lights off darkens
  the room with an overlay that ignores pointer events and turns off the chandelier glow and
  pendant bulbs. Tree lights are drawn above that overlay, so they shine in the dark.
- Room code stays local to `Reception.tsx` (own switch and keyboard helper) instead of
  sharing with the entry, to avoid cross-branch refactorings during the hackathon.
- Clickable objects (switches, Sugus box, sample products, office door with its reader) use
  a local `Clickable` wrapper: button role, Enter/Space, invisible hit zone, focus outline.
- Sugus box: each click drops one Sugus (random colour, spot and angle) that falls to the
  floor in front of the desk with a small bounce (Web Animations API); at most 40 stay.
- Sample products toggle together: the black device's screen and the blue device's face
  light up, small LEDs blink (`motion-safe:animate-pulse`).
- Visitor badge: purple card with lanyard (shiny gold with twinkling sparkles once elevated), hanging in the big tree like an ornament. Clicking the tree (a `Clickable`; the hanging badge lets clicks through) shakes it and its glow around the tree's foot and swings the badge, harder with each click; on the third click the badge falls to the floor with a CSS transition. Once loose it is dragged with pointer events
  (pointer capture, positions converted with `getScreenCTM()`); drop zones are the reception
  computer and the office door. Dragging is pointer-only for now (no keyboard alternative).
- Office door: a black-framed glass sliding door (from a photo of the real entrance) under a
  black steel staircase whose landing sits right above it. A corridor with a pinboard shows
  through the glass. Opening slides the panes apart (`translateX(±80px)`, 700 ms) and fades
  in the lit corridor and floor beam above the dark overlay. The badge reader LED turns green.
- The door talks in a local speech bubble (copy of the entry's) to the left of the door.
- Ceiling: painted steel as in the photos (lattice trusses along the skylights, cross girders
  with a zigzag web, two hanging ceiling panels), but muted (grey outline, light-grey core,
  70% opacity) so it stays in the background instead of drawing the eye.
- Round desk: a ring with an open middle (as in the photos). Through the opening the inside
  of the back cabinets and the receptionist's chair show; the counter top is a white ring
  around it. The large monitor stands on the front right of the ring (no keyboard), with a badge reader built into its bottom bezel that marks where the badge goes (LED amber while waiting, cyan with a badge, green once elevated). The Sugus box sits on the left of the counter.
- Reception computer: a large monitor with bold 16-unit screen text so the badge admin is
  readable. Elevating shows "ELEVATING…" with a filling progress bar, then the screen flashes
  and stays green ("STAFF / all areas").
- Disco mode: a mirror ball (radial-gradient sphere, facet lines that slide to fake a spin,
  twinkling highlights) slides down from above the ceiling to (840, 405) under the
  chandelier. Lights: a full-room wash cycling through six colours at 16% opacity, six
  coloured beams rotating around the ball (`mix-blend-mode: screen`) and twinkling spots.
  All drawn above the dark overlay and ignoring pointer events; endless Web Animations, which
  are skipped when the user prefers reduced motion (the ball and lights then stay still).
- Aura face scanner on a wooden side table in the bottom-left corner, drawn in front of the
  sofa and slightly tilted. Its light modules also exist in a layer above the dark overlay:
  dim warm dots while idle; during a scan they blink in turn and a white radial flash pulses
  (endless Web Animations, skipped under reduced motion).
- Night, no people.
