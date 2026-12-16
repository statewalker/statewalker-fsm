---
"@statewalker/fsm.process.view-shadcn": minor
---

The debugger's timeline:

- **zooms**: zoom in, zoom out and reset buttons; Ctrl/⌘ + wheel around the pointer; a pinch on a touch screen. A drag (one finger, or the mouse) or a horizontal wheel pans; vertical swipes still scroll the page;
- has an **axis on top**, in **real time** (round steps: ms, s, minutes) or in **events** (every two neighbouring events, a visit's start or end, the same distance apart), with faint grid lines;
- **fits its labels**: each is shortened to its bar, a tiny bar's label may run past its end, and where two labels of a row would still overlap the earlier one stays (zooming in shows the rest; the tooltip keeps the full name);
- draws its bars in **soft tints** of the theme instead of solid fills: a running visit a light `primary` tint with a hairline edge, a finished one `muted`, the picked one the focus ring, the cursor a thin translucent line; it stays readable without leading the page, in light and dark themes.
