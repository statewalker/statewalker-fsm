# PROTOTYPE — process debugger UIs

Throwaway. It answers one question: **what should a debugger for hierarchical processes look like?**
Five structurally different UIs (A–E) debug the same recorded run of one process (a product report,
four levels deep, with loops, a per-section sub-process and a user review); they share one debug
session, so the position, breakpoints and watches survive a switch between them. A sixth (F) debugs
runs where states spawn child processes, and has its own session.

## The six variants

| Key | Modelled on | Where you are | How you move | What it is good at |
|---|---|---|---|---|
| A | VS Code / Visual Studio | the current line of the process definition, shown as source | toolbar + F-keys; gutter breakpoints | everything a developer expects: Autos since the frame was entered, Watch, Call stack of active states, Breakpoints, console |
| B | Chrome DevTools Sources | the active state on the chart of its composite | sidebar controls; navigator; breadcrumbs | one level at a time; event breakpoints grouped by actor; "pause on gate failures" |
| C | Redux DevTools | the selected event in the list of all events | click an event; slider; skip (stub) | time travel: diff per event, the active path per event, replay without an event |
| D | Stately Inspector / Camunda Cockpit | a token on a diagram of the whole process | floating controls; click a state | the shape of the process; visits and time overlays; send an event or move the token (stubs) |
| E | Temporal event history / profiler | a playhead on one lane per level | click the ruler, a diamond or a bar | where time went; what happened while a state was active |
| F | a profiler's flame chart + DevTools | a playhead over one track per process instance | wheel zoom, drag pan; F-keys; click a track | which child processes a run spawned, from which state, in parallel; the chart, stack and data of any one of them |

A and B keep the standard panel organisation (commands, stack, variables, watch, breakpoints,
console). C, D and E each drop it for one primary view. F puts a flame chart on top and the standard
panels below it, for the process picked in the chart.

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

## Variant F: processes that spawn processes

A state may spawn child process instances, one per item (`ExtractSections` spawns one
`ExtractSection` per mapped section; an `ExtractSection` with thin sources spawns a `ResolveGap`; the
audit spawns one `FactCheck` per flagged claim). The children run in parallel; the spawning state
waits for all of them. Three recorded runs (the select in the header) take different paths, so they
spawn different processes, and the track tree differs from run to run.

- **Tracks.** One per process instance, children under their parent in the tree; each state is a
  block, nested states stacked below their parent like call frames; a dashed connector runs from
  the spawning block to the child's track. Only what happened up to the playhead is drawn: tracks
  appear when their process is spawned. "Ghost the future" draws the whole recording, faded.
- **Navigation, as in DevTools flame charts.** Wheel zooms around the pointer, drag pans, Shift+wheel
  scrolls the tracks, a horizontal swipe pans, W/S zoom and A/D pan. "Wall time" or "per event"
  spacing; the diamonds under the ruler are every event of the run.
- **The focused process** is the one clicked (track, block, breadcrumb, stack frame), else the one
  that moved last; "follow execution" un-pins it. The bottom panels show it: its state chart (or
  the event log), the stack, and the debug panel with Watch, Breakpoints, Scope (its data, then its
  parent's) and breakpoints on spawns and events.
- **Steps.** Into = the next event of any process; over = the next event of the focused process, so
  stepping over a spawning state runs all its children; out = until the focused process leaves its
  parent state, or finishes. The stack lists the focused process's states, then the states of its
  ancestors that are waiting for it.
- **Before the start** (position -1, also after Restart) only the root process exists and the chart
  shows its top level.

## The state chart: which side an arrow takes

The chart of variant F is SVG in the look of variant D. A composite stacks its children top to
bottom in declaration order, which is taken as the main flow. Transitions are routed by where they
go, so the main flow reads straight down and the exceptions are visible at a glance:

```
             ●                         next      → straight arrow down the gap
             │ start                   shortcut  → a lane on the RIGHT (later state, early exit)
       ┌─────▼──────┐                  back link → a lane on the LEFT (earlier state, itself)
       │ Retrieve   ├───┐ passagesFound
       └─────┬──────┘   │
             │ sourcesThin
       ┌─────▼──────┐   │
       │ Fill gap   ├───┼───┐ sectionSkipped
       └─────┬──────┘   │   │
             │ gapFilled│   │
       ┌─────▼──────┐   │   │
   ┌──►│ Write      │◄──┘   │
   │   └─────┬──────┘       │
   │         │ sectionWritten
   │   ┌─────▼──────┐       │
   └───┤ Check cit. │       │       citationsMissing: back link on the left
       └─────┬──────┘       │
             │ sectionCited │
             ◎◄─────────────┘
```

Every shortcut and back link has its own lane (shorter spans inside), so arrows never share a
segment. Declaration order matters: a state declared out of flow order turns ordinary transitions
into shortcuts and back links. In focus mode a composite shows its children only while it is on
the active path (or picked), and the chart scrolls to the token.

## What will surprise you

- **Sending an event, moving the token, skipping an event and Stop do nothing to the run.** They
  are stubs that write a `[stub] …` line to the console: a replay cannot change.
- **Reloading the page resets the session** (position, breakpoints, watches); only the theme is
  kept.
- **In F, watches that name another process's data show `<not available>`.** Watches run against the
  focused process's data, and each process has its own (`passages` exists in an ExtractSection,
  `sections` in the product report).
- **Watch and console expressions run as JavaScript**, with the top-level keys of the process data
  in scope.

## Layout

```
src/process/      model.ts (process tree, recorded steps), product-report.ts (the sample + its run)
src/multi/        model.ts (multi-process runs: instances, merged steps, snapshots),
                  product-report-runs.ts (4 process definitions, 3 scenario runs), session.ts (F's session)
src/chart/        layout.ts (nested chart layout, edge routing), state-chart.tsx (SVG renderer)
src/debugger/     session.ts (commands, breakpoints, stack), panels.tsx (watch, breakpoints,
                  call stack, console for A and B), ui.tsx (actor colours, value tree, debug keys)
src/variants/     a-ide, b-devtools, c-time-travel, d-canvas, e-timeline, f-flame (+ f-flame-tracks)
src/app/          main.tsx (the switcher), index.html
scripts/          bundle.mjs (Rolldown + Tailwind CLI, inlined into one page), dev.mjs, build.mjs
```
