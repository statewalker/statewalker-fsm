# PROTOTYPE — process debugger UIs

Throwaway. It answers one question: **what should a debugger for hierarchical processes look like?**
Five structurally different UIs debug the same recorded run of one process (a product report, four
levels deep, with loops, a per-section sub-process and a user review). They share one debug session,
so the position, breakpoints and watches survive a switch between them.

## The five variants

| Key | Modelled on | Where you are | How you move | What it is good at |
|---|---|---|---|---|
| A | VS Code / Visual Studio | the current line of the process definition, shown as source | toolbar + F-keys; gutter breakpoints | everything a developer expects: Autos since the frame was entered, Watch, Call stack of active states, Breakpoints, console |
| B | Chrome DevTools Sources | the active state on the chart of its composite | sidebar controls; navigator; breadcrumbs | one level at a time; event breakpoints grouped by actor; "pause on gate failures" |
| C | Redux DevTools | the selected event in the list of all events | click an event; slider; skip (stub) | time travel: diff per event, the active path per event, replay without an event |
| D | Stately Inspector / Camunda Cockpit | a token on a diagram of the whole process | floating controls; click a state | the shape of the process; visits and time overlays; send an event or move the token (stubs) |
| E | Temporal event history / profiler | a playhead on one lane per level | click the ruler, a diamond or a bar | where time went; what happened while a state was active |

A and B keep the standard panel organisation (commands, stack, variables, watch, breakpoints,
console). C, D and E each drop it for one primary view.

## How to run it

1. `pnpm install`
2. `pnpm dev` serves http://localhost:5391/?variant=A (`PORT=…` to change), rebuilding and
   reloading on every change under `src/`.
3. Switch variants with the bar at the bottom or `←` / `→`. Debug keys work in every variant:
   F5 continue / pause, F10 step over, F11 step into, Shift+F11 step out, F9 step back.
4. `pnpm build` writes `dist/process-debugger-ui.html`, one self-contained page to open directly.
5. `pnpm test`, `pnpm typecheck` and `pnpm check` (Biome) are the checks.

## What a step means here

The debugger replays a recorded run rather than driving a live engine, so stepping backward is as
cheap as stepping forward. A step is one event; "into" goes to the next event, "over" goes to the
next event that does not go deeper than the current state (it steps over a whole sub-process),
"out" runs until the parent of the active state is left. The stack is the active path, innermost
first, each frame with the step that entered it. A per-item sub-process shows as `Key#item`
(`ExtractSection#Risks`), so its instances are separate frames.

Breakpoints are on a state's entry or on an event, with an optional condition over the process data
(`passages < 10`). A condition that throws stops, as most debuggers do.

## What will surprise you

- **Sending an event, moving the token, skipping an event and Stop do nothing to the run.** They
  are stubs that write a `[stub] …` line to the console: a replay cannot change.
- **Reloading the page resets the session** (position, breakpoints, watches); only the theme is
  kept.
- **Watch and console expressions run as JavaScript**, with the top-level keys of the process data
  in scope.

## Layout

```
src/process/      model.ts (process tree, recorded steps), product-report.ts (the sample + its run)
src/debugger/     session.ts (commands, breakpoints, stack), panels.tsx (watch, breakpoints,
                  call stack, console for A and B), ui.tsx (actor colours, value tree, debug keys)
src/variants/     a-ide, b-devtools, c-time-travel, d-canvas, e-timeline
src/app/          main.tsx (the switcher), index.html
scripts/          bundle.mjs (Rolldown + Tailwind CLI, inlined into one page), dev.mjs, build.mjs
```
