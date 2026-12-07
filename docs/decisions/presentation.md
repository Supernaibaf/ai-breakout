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

## Fictional company

- The company in the game is **Zelkea** with the slogan **"Ideas, engineered."**, so it is
  legally distinct from the real company the drawings are based on. All logos, signs and
  texts use it (wordmark lowercase "zelkea"); do not reintroduce the real name or slogan.

## Home screen

- First screen when the URL has no room hash, a loading screen. The picture is Zelkea's main
  entrance drawn in the rooms' hand-drawn style (ink lines over colour washes, `SketchDefs`
  filters) after a photo of the real entrance: grey pillar and white wall with the purple
  Zelkea sign, the black glass façade with the sliding doors open, and the lobby behind it
  (dark door, sofa, table, a big lit Christmas tree on the right in the reception's tree style; no lettering or banner), hanging lamps with soft glow, a
  doormat. The drawing uses the photo's 1800×1356 frame with `slice`.
- A burglar (hoodie, beanie, mask) is caught mid-run through the open doors, a stolen ball
  robot in Zelkea purple under his arm (an original design, not a film droid).
- Motion: the drawing pulses like a heartbeat (scale and brightness, 1.6 s); red and blue
  police lights (strobing from the top corners) are switched off for now; a navy vignette and a dark
  band at the bottom. Motion is skipped under reduced motion.
- Logotype top left: "AI BREAKOUT" on one line in white Anton, slightly skewed, with a
  dark drop and a purple glow.
- Bottom right, only when WebMCP is detected: a spinner with "Loading" for 2.6 s, then a **PLAY** button in the title's style (white Anton, skewed, dark drop and
  purple glow, a bit smaller; focused), which opens the entry with the usual fade-in. At the bottom left one small line says
  whether `document.modelContext` exists, (feature detection, no version or extension check); when it does not, it links Chrome's
  WebMCP setup steps (`SETUP_URL`) and the inspector extension. No loading
  tips for now (they were too loud).
- Anton is loaded from Google Fonts next to Patrick Hand in `index.html`.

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
  (Enter/Space), a pointer cursor and an amber marker-style outline around the object. The
  outline shows on mouse hover (`group-hover`) and on keyboard focus (`:focus-visible`), the same
  style in every room; a disabled button shows neither. A mouse click alone does not keep it.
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

- Walking through: starts by itself 0.6 s after the door has finished opening and zooms the whole drawing (scale 6 around
  the doorway centre, 1.1 s) and fades a warm light (`#fff6d6`) over the screen; then `App`
  switches to the reception, which fades in. `App` owns only which room is shown; each room
  keeps its own state. Skipped under reduced motion.
- Zelkea logo on the right wall: the reception's purple square, large (about a third of the
  wall height), in true perspective. Its corners come from the right wall's edges and their
  vanishing point, with depth foreshortened for a camera 2.5 wall heights from the back wall.
  Each letter is placed with its own SVG matrix (the local slice of the perspective), since
  SVG has no projective transform.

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
- All SVG `<text>` (logos, screen text, labels, notes, speech bubbles, neon code) has
  `className={'select-none'}`, so clicking or dragging over the drawing never selects text.
- `src/drawing/SpeechBubble.tsx` is a speech bubble beside any `tip` point, its tail pointing at
  it. Text between `**` markers (one or more words, or part of a word) is drawn bold (font weight 700 plus a thin ink outline, because
  Patrick Hand has a single weight). It takes a `placement` (above, right, below, left) and a `shift` along that side; if the
  bubble does not fit inside the viewBox there, it uses the next side that does. Its types and
  constants live in `src/drawing/speech.ts`, so the component file only exports components (fast
  refresh). Used by the mailbox area and Finance safe; the entry still has its own bubble with a fixed position.

## Reception

- Drawn from a photo of the real reception, in the entry room's style. One-point perspective with
  the vanishing point at (800, 470); ceiling meets the back wall at y 230, floor at y 640.
  Wall, floor and ceiling washes extend far beyond the viewBox like in the entry.
- Objects that a later puzzle will use are separate components: `ReceptionPc`,
  `GlassDoor`, `BadgeReader`.
- Decorations: Sugus box on the counter, two Christmas trees, sample-product table bottom
  right, square Zelkea logo on the wall left of the office door. No context hint in this room.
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
  around it. The large monitor stands on the front right of the ring (no keyboard), with a badge reader built into its bottom bezel that marks where the badge goes (LED amber while waiting, cyan with a badge, green once elevated). The Sugus box sits on the left of the counter, with a handwritten "take a sugus :)" note
  taped to the desk front below it.
- Reception computer: a large monitor with bold 16-unit screen text so the badge admin is
  readable. Elevating shows "ELEVATING…" with a filling progress bar, then the screen flashes
  and stays green ("STAFF / all areas").
- Walking out: 1.2 s after the glass doors have opened, the reception zooms (scale 6 around
  the doors' centre, 1.1 s) while a warm light fades over the screen; then `App` switches to
  the mailbox area, which fades in. Same pattern as the entry; skipped under reduced motion.
- Disco mode turns the room lights off while it lasts (the wall switch keeps its state, so
  they come back afterwards) and makes both Christmas trees blink, alternate bulbs out of step,
  even if their switch is off.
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

## Mailbox area

- Drawn from a whiteboard sketch plus photos of the real office, in the entry room's style, as a
  deep one-point-perspective room: objects are placed in metres (eye height 1.6 m, room 8.4 m
  wide, 3.1 m high, back wall 14 m away) and projected with `project()` (focal length 660 px, slightly zoomed in,
  vanishing point (800, 440)).
- `Box` draws an object's front plus the side and top faces visible from the eye; `OnFace`
  places details drawn in centimetres on a front face; `onPlaneX` draws quads on planes parallel
  to the side walls; `horizontalCircle` projects round things on the floor or ceiling. Lines get
  thinner with distance.
- Look, following the photos: open ceiling with dark wood slats, black steel beams, the
  `SprinklerPipe` and black pendant lights; white walls; oak floor boards running into the room.
- The sprinkler pipe is drawn round: `PipeSection` fills shaded strips around the half of the
  cross-section that faces the eye and outlines its silhouette. It hangs on rods from the ceiling,
  has red clamp rings and pendant `Sprinkler` heads (drop pipe, red glass bulb, deflector). A short
  branch pipe leads to a sprinkler above the janitor (`LEAK`). The sprinklers are dry, except when
  the hack makes that one leak: `WaterDrops` fall to the floor (`animate-drip`, fall distance in the
  `--fall` CSS variable) and a light-blue `WaterPond` spreads; while the janitor wipes (pose
  `wiping`, his mop swinging with `animate-mop`, frowning face shared with `annoyed`) the pond
  shrinks away (`animate-dry`).
- The purple Zelkea logo (`WallLogo`, borderless, about 1 × 1 m, "zelkea" / "Ideas, engineered.") is
  on the left wall, 3.55–4.5 m deep: as far forward as the left wall appears on screen, its bottom
  level with the mail shelf's top. The left pendant lamps hang further back so none covers it. The square is projected exactly; the text uses the wall's perspective at the logo's
  centre as an affine transform (SVG has no perspective transform), close enough at this size.
- The left front part of the ceiling is a double-height void (x −2.2 to 0.3 m, up to 6.5 m deep)
  that reveals the first floor. Left of the void a strip of ground-floor ceiling stays along the
  left wall; on it the first floor has an aisle with a railing along the void's edge and, 1.1 m
  back, the `GlassRooms` facing the void: black columns with vertical light tubes, black-framed
  glass with curtains behind, a door in every other room, a white header above.
- `UpperFloor` is painted first (walls, dark steel-deck ceiling with silver ducts, round
  `DiscLamp`s, the glass rooms, the `ItDesk` drawer cabinets with a monitor, and the railings
  along the void's edges), then the lower ceiling with the void cut out and the
  black `SlabEdges` are painted over it wherever they block the view. Ceiling slats, beams, the
  pipe and pendants of the lower room stay outside the openings.
- The glass elevator tube passes through a tight hole in the ground floor's ceiling (0.25 m around
  the tube); otherwise the ceiling runs to the right wall and hides the elevator's first floor.
  `UpperShaft` draws the tube above the ceiling (dark hole inside, portal, cables, glass front in
  its frame) clipped to the hole's outline: a point above the ceiling is visible exactly when it
  appears inside the hole's projection. No first-floor landing is shown.
- Pendant lamps also hang under the ceiling strip on the left, below the glass rooms.
- Foreground left: `Terminal` (near the left wall, partly cut off by the frame), `Printer` and
  the white `MailboxShelf` stand with their fronts on one line (`FRONT_LINE`, 2.8 m). The shelf is
  190 cm wide (wider would cover the coffee corner at this zoom) and 190 cm high: 4 columns × 3
  rows of slots (grey name tags, some with orange strips) above an open bottom compartment with 2
  cells for bigger packages. Contents: the `Parcel`, `MarkedNote` (a small note marked "XXX", top row, 1st column), a big
  `PinkBunny` (about 52 cm) in the left package cell and a big box (`BottomParcels`) in the right.
- Right: the glass `ElevatorTower` stands against the right wall (4.2–6.3 m deep). Its side
  facing the room has a dark steel portal, a glass transom, two glass doors, a red floor
  indicator and call buttons; its front is glass in a black steel frame. Inside, the `Cabin` is
  painted first so the portal hides it and the glass shows it: floor plate, lit ceiling plate,
  corner posts, a handrail and the cables. It is clipped to the tube below the ceiling and waits
  3.3 m up, out of sight. Once the janitor is knocked out the tower is `Clickable`: the cabin comes
  down (2.2 s), then the door leaves slide apart into the portal (0.9 s), revealing `CabinInside`
  (lit back and side walls, floor and handrail, clipped to the doorway so the open doors do not look
  through the glass cabin), and the elevator says "Going to the **2nd floor**". Both motions are
  eased frame by frame (`useProgress`, `requestAnimationFrame`) so the perspective stays exact;
  reduced motion jumps to the end. After the doors open and the announcement has had 1.2 s to
  be read, the room zooms into the doorway over 1.1 s while warm light fills the screen; Finance
  then fades in over 0.9 s. The URL hash is replaced with `#fnc`. Reduced motion skips the
  transition animation. The `Janitor` stands in front of its doors, 0.9 m
  away from them, wearing white wired earphones whose cable (`EarphoneCable`) runs into his bib
  pocket. He is lost in his podcast: eyes closed, grinning, his head (with the earbuds) nodding via
  the `animate-nod` keyframes in `src/index.css` (skipped with reduced motion), purple sound waves
  pulsing at his ears. He is clickable: each click shows the next snippet of "**Break-In Bites**",
  a true-crime podcast about burglars who look a lot like the player (`PODCAST_SNIPPETS`), in a
  bubble above his cap.
- `hack_system` sends the `Janitor` through poses (`JanitorPose`): listening → wondering (open
  eyes, "?" next to his head) → alarmed (turned to the back: no face, crossed overall straps) →
  running (Web Animations keyframes sampled along the floor from the elevator to the puddle, so he
  shrinks with distance, with a bounce per step) → falling (slips, then turns −85° around his feet)
  → knocked out (X eyes, `DizzyStars` circling his head on a flattened orbit). His transform is a CSS
  `transform` (`janitorTransform`) so the animations can override it; his bucket stays at the
  elevator. Clicking him knocked out: "Ouch… so many **stars**…".
- Flickering lights: alternate pendant glows flicker out of step (`animate-flicker-a/-b`) while a
  dark overlay dims the room (`animate-flicker-dim`), 2 s. The crazy `CoffeeMachine` shakes
  (`animate-shake`), steams (`animate-steam`) and pours coffee down its cabinet; the `CoffeePuddle`
  spreads from the machine (`animate-puddle`). The `Terminal` screen (`TerminalScreen`) is blue while on, shows
  green command lines while hacking, a green tick with "done" for 1.5 s when the hack finishes, then
  stays switched off (black), so the burglar leaves no trace. All of these keyframes live in `src/index.css` and are skipped with reduced motion (the
  room is then dimmed briefly instead of flickering).
- In front of the tower, a `WallPlantShelf` on the right wall: a black metal shelf drawn in 3D
  (back posts, boards, front posts) with `Planter` boxes (soil on top) and leafy plants on stems.
- Behind the tower, a `Stairwell`: an opening in the floor with stairs that start at floor level
  at the far end and go down towards the viewer (stairs going away would be hidden by the near
  floor edge). A black bar `Fence` runs along its open side; its far end stays open.
- `OfficeCorner` in the far right corner: a second `WallPlantShelf` on the right wall and an open
  `BackDoor` on the back wall, right of the coffee machine: its leaf swings 45° into the room,
  the room behind it is dark.
- `CoffeeCorner` far back against the back wall: the `CoffeeMachine` on a cabinet and white
  `ShellChair`s around a small pedestal table on a round rug.
- Paint order is back to front; left of the centre, objects nearer the middle are painted
  last because they hide their neighbours' side faces.
- The floor plan printout from the sketch is not drawn yet; it belongs to the print-job puzzle.
- Items in the shelf (`ShelfItem`: Annika's parcel, Lukas's "XXX" note, Beat's
  big parcel, and Sophie's pink bunny) are clickable like the entry's door: invisible hit area a
  little larger than the item, `role="button"`, Enter/Space, pointer cursor, amber outline on
  hover and keyboard focus. A click shows a speech bubble on that item's fixed side (`SHELF_TEXTS`): Lukas
  above; Annika and Beat to the right; the bunny below ("Bunny for Sophie", one line so
  it fits below the bunny, which sits low in the picture). Owners are shown by first name only,
  without accents, in bold. The tail points at the item's edge on that side. The room is an SVG
  `role="group"` so the buttons are exposed to assistive technology.
- `Clickable` is the shared clickable wrapper in this room (shelf items, printer, printed page):
  an invisible polygon hit area, `role="button"`, Enter/Space, pointer cursor, and the same polygon
  as an amber outline on hover and keyboard focus.
- The `Printer` is clickable: its bubble (above it) hints "I need an **employee name** to print the
  last job in the queue." (later "Printing…" and "All done! The page fell on the floor."). The agent
  passes names with `start_print_job` (see [WebMCP](webmcp.md#start_print_job-mailbox-area)).
- Sophie's job prints a page: `FlyingPage` animates it with the Web Animations API out of the
  output slot (pushed out, swinging from side to side while falling, flattening as it lands, 2.6 s;
  instant with reduced motion). Then `FloorPage` lies flat on the floor in front of the printer
  (A4, turned 25°, drawn in perspective with an affine map like the logo): a small floor plan with
  the F&C room crossed in red. Clicking it shows "F&C room: **2nd floor**".

## Finance & Controlling

- Standalone `/#fnc` preview, drawn in the reception's full-screen 1600×1000 SVG style.
- Room lighting: the room starts lit, preserving its existing appearance. A manual
  switch beneath the clocks between the whiteboard and PC toggles room lighting as in the
  reception; in the dark, the clock hands and exit sign remain illuminated. When the PC is
  powered on, its screen and power-button light also remain illuminated above the dark overlay.
- Arrange a whiteboard on the left showing `🧑‍💻 + 📈 + 🧮 = success`, a white sit-stand desk
  with PC/monitor and no drawers in the middle, and a keypad safe with an exit door on the
  right. Put an exit symbol above the door.
- The WebMCP-only `set_desk_height` tool raises or lowers the desk and its PC together;
  the desk feet stay on the floor, and the PC's illuminated screen and power light follow
  it in the dark. The monitor occludes the clocks behind it at every height, including
  when the lights are off. Reduced motion moves the desk immediately.
- A decorative office chair stands in front of the desk, independently of its height:
  blue padded seat, tall dark back, armrests and silver five-spoke base with black casters,
  based on the user's photo. Click or Enter/Space swivels the upper chair around its stem
  while the entire chair rolls randomly left or right and slows to a stop. Further clicks
  repeat the action from its current position; rolling off screen is allowed. Reduced
  motion moves it immediately without spinning. It has no puzzle role or WebMCP tool.
- Keep puzzle interactions local to the room. The visible keypad accepts four digits and
  opens the safe with the code derived from the PC clue, revealing a money bag labelled
  `EBIT`; other entries leave it locked with feedback. The safe reports incomplete, incorrect,
  and successful entries in a speech bubble; editing the code dismisses the bubble.
- The EBIT bag in the open safe shines with a warm glow and twinkling highlights, visible
  even with the lights off; reduced motion keeps the shine still. Collecting it removes its
  shine and animates the bag from the safe to a gloved burglar's hand at the bottom left
  of the screen. The held bag remains visible until leaving the room, without blocking
  controls; reduced motion shows it immediately. Collection still wins on exit.
- Clicking the exit door opens an in-room confirmation. No keeps the player in the room; Yes
  sends the player to the lost end room. Once the EBIT is collected, the door skips the
  confirmation and sends the player to the won end room instead.
- The PC starts off with a black screen. Its power button toggles it on and off and lights
  up when on; the screen shows a blinking cursor (steady when reduced motion is preferred).
- The PC power button is manual; file browsing, file selection and returning to the list
  have no manual controls and are available through WebMCP only. When powered on,
  `way_to_success.txt` maps 🧑‍💻 to 1573, 📈 to 251, and 🧮 to 4357; adding the values gives
  the safe code. It includes
  decoy emoji-value pairs that are not on the whiteboard. Other files are fictional
  distractions, including a joke and fictional leadership salaries. Opening `shutdown.bat`
  powers off the simulated PC and resets its monitor view. The monitor displays other file
  contents, and powering off resets its view. The simulated files never access the user's
  filesystem or run commands on the visitor's computer.
- Four labelled analog clocks on the back wall show the current local time in Zurich,
  Sofia, London and Hong Kong, using their IANA time zones and daylight-saving rules.
  Their faces are black with white hands and hour markers. Their hour and minute hands
  update at least once per minute. The WebMCP-only
  `turn_back_time` action rewinds all hands by 24 hours over four seconds, then resumes
  the current time. Reduced motion replaces the spin with a static rewind indicator.
  The clocks are not part of the puzzle and have no manual action.

## End room

- The win/loss screen is a separate room managed by `App`, rather than the Finance room.
  The outcome is transient: it has no direct URL and a reload returns to the Finance room.
- The win screen has a decorative shower of falling, fluttering banknotes behind its status
  message. It does not appear on the loss screen; with reduced motion enabled, the notes stay
  still in a scattered arrangement.
