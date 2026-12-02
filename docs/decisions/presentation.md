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
