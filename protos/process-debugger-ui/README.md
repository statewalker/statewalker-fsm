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
| F | a profiler's flame chart + DevTools | a playhead over one track per process instance; the bold chain in the state tree | wheel zoom, drag pan; F-keys; click a track, a tree row or a chart state | which child processes a run spawned, from which state, in parallel; any state of any of them, with its sub-states |

A and B keep the standard panel organisation (commands, stack, variables, watch, breakpoints,
console). C, D and E each drop it for one primary view. F puts a flame chart on top; below it the stack
becomes a tree of every process and state, beside the picked state and its chart, with the standard
debug panel on the right.

## How to run it

1. `pnpm install` and `pnpm --filter "./packages/*" build` at the repository root
2. `pnpm dev` serves http://localhost:5391/?variant=A (`PORT=…` to change), rebuilding and
   reloading on every change under `src/`.
3. Switch variants with the bar at the bottom or `←` / `→`. Debug keys work in every variant:
   F5 continue / pause, F10 step over, F11 step into, Shift+F11 step out, F9 step back.
4. In F, pick a process description and press **Execute**: the package's own engine runs it, and
   its log lands in `runs/` (see "Executing a description").
5. `pnpm build` writes `dist/process-debugger-ui.html`, one self-contained page to open directly.
6. `pnpm test`, `pnpm typecheck` and `pnpm check` (Biome) are the checks.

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

- **Tracks.** The left panel is a tree of processes and their states, one track per row. A closed
  process or state is one track: every state below it is a block, nested states stacked below
  their parent like call frames. Opening it gives each sub-state its own row (an open state keeps
  only its own block; an open process shows its lifetime). Sub-processes are always rows under
  their parent process, and under the state that spawned them when that state is open (a
  spawning state opens into the processes it spawned); a dashed connector runs from the spawning
  block to the child's track. Clicking a state row picks the state. Only what happened up to the playhead is drawn: tracks
  appear when their process is spawned. "Ghost the future" draws the whole recording, faded.
- **Navigation, as in DevTools flame charts.** Wheel zooms around the pointer, drag pans, Shift+wheel
  scrolls the tracks, a horizontal swipe pans, W/S zoom and A/D pan. "Wall time" or "per event"
  spacing; the diamonds under the ruler are every event of the run.
- **The State view (bottom left) is the stack drawn as a tree.** Left: every process alive so far
  as one outline: a process, its states, nested states. A spawning state opens like a composite:
  its sub-states are the states of the process it spawns, combined over every instance spawned
  there ("active in 3", visits summed), then a "spawned processes" list with each instance and its
  own states (with a done/spawned badge on the state). Active states are bold and their branches
  open by themselves, so the stack is the bold chain from the root down. Right: the picked state,
  with its status and visits per instance (click to jump), breakpoint and condition, the events it
  can fire (with the source, trigger and condition a description gives them), its goal, the
  processes it spawned and what changed in it; below, the chart of its sub-states, with a token
  for each active instance. A leaf has none, so it has no chart panel: its info takes the whole
  height (a parent's chart in its place read as the leaf's own sub-states). Clicking a state on
  the chart picks it in the tree.
- **Real process descriptions, without a run.** The select also lists the HFSM levels of the
  process-explorer-a2ui packages (product report L0–L2), read in place from
  `../process-explorer-a2ui/src-processes/` (its packages). A description has no steps: only the root
  exists, stepping does nothing, and the State view explores the whole definition (Execute runs it). A state
  whose `process` names several workers gets one child per kind, each opening into that worker's
  states.
- **Executing a description.** Execute runs the description with its package's own engine
  (process-explorer-a2ui: actions, triggers, UI and autopilot layers, fake services at the chosen
  pace). It loads paused, as a debugger loads a program. At the live edge Continue resumes the
  engine, Pause holds every proposed event, and a step lets one event through (over and out act
  as into there); behind the edge the commands move through what is recorded, as in a recording.
  The debug panel lists the held events and, for the focused process, the events it can take:
  clicking one forces it. With the autopilot off, the run waits at each user stop until an event is
  forced. A breakpoint pauses the engine on the step that hits it.
- **Every execution is logged, and a log reproduces it.** The log (`runs/<package>-<level>-<time>.jsonl`,
  one JSON object per line) holds each instance with its initial data, each step with the data it
  changed, and each user decision (the intent and its arguments) or forced event, keyed by
  instance, state and visit. Opening a saved log rebuilds the run without the engine. **Re-run**
  executes it again with the autopilot off: a replay layer performs the logged decisions in the
  same states and visits, and the header says whether every instance took the same events
  ("✓ reproduces …") or where it first differed.
- **The process's own UI, in a window.** An execution starts with the package's UI layer off: the
  process runs without its widgets. **UI layer off/on** in the header switches it: on, the
  engine mounts the widgets of the active states (at once, mid-run too) and a popup opens; off, they
  are taken down and the popup closes. The popup (this page with `?view=process-ui`; any tab opened
  at that address by hand works the same, and shows "UI layer is off" while it is) shows what
  the process shows its user: the widgets the package's UI layer mounted for the focused instance
  and its ancestors, laid out as process-explorer-a2ui lays them out. It is A2UI end to end: the
  debugger page renders the widgets as an A2UI surface (a2ui's `workspaceView` and `SurfaceWriter`)
  and broadcasts it on a same-origin BroadcastChannel; the window holds only a2ui's renderer (its
  shadcn catalog) and sends each control back as an `intent` action, which goes to the widget's
  mount. Either side may load first or reload: the window says it is ready, the debugger page says
  hello, and the whole surface is sent again. A decision taken there is logged as the autopilot's are, so Re-run replays
  it. The window follows the run select and the focused instance (pick a worker to see its own
  widget); the autopilot is left as it is, so with it off the window is where the user acts.
- **A combined sub-process state is the child definition, not one instance.** Its breakpoint is set
  on that definition, so it stops in every instance of it ("break on entry (every Extract
  section)"); to look at one instance, pick it under "spawned processes".
- **The picked state** is the one clicked (tree row, chart state, block); clicking a track or a
  process row picks the process itself (its top-level chart), and the tree opens and scrolls to it.
  Any pick switches the bottom left to the State view. Otherwise it is the active state of the
  process that moved last; "follow execution" returns to that. The debug panel on the right
  (Watch, Breakpoints, Scope with its data then its parent's, spawn and event breakpoints) is for
  the picked state's process.
- **Steps.** Into = the next event of any process; over = the next event of the focused process, so
  stepping over a spawning state runs all its children; out = until the focused process leaves its
  parent state, or finishes.
- **Before the start** (position -1, also after Restart) only the root process exists and the chart
  shows its top level.

## The state chart: which side an arrow takes

The chart of variant F is SVG in the look of variant D; the State view shows one level of it
(the picked state's sub-states), but the layout nests to any depth. A composite lines its children
up left to right in declaration order, on one axis, which is taken as the main flow. Transitions
are routed by where they go, so the main flow reads straight across and the exceptions are
visible at a glance:

```
                   ┌───────── passagesFound ─────────┐        sectionSkipped ──────────────┐
                   │                    ┌────────────┼──────────────────────────────────┐  │
  ● start ┌────────┴─┐ sourcesThin ┌────┴─────┐ gapFilled ┌─▼────────┐ sectionWritten ┌───────────┐ sectionCited  ▼
  └──────►│ Retrieve │────────────►│ Fill gap │──────────►│ Write    │───────────────►│ Check cit.│────────────► ◎
          └──────────┘             └──────────┘           └─────▲────┘                └─────┬─────┘
                                                                └──── citationsMissing ─────┘
  next      → a straight arrow right, across the gap (the gap widens to fit its label)
  shortcut  → a lane ABOVE the row (a later state, an early exit)
  back link → a lane BELOW the row (an earlier state, the state itself)
```

Every shortcut and back link has its own lane (shorter spans nearer the row), so arrows never
share a segment. There is one arrow per source and target: when several events take it, its label
is their number ("3 events"). Labels are drawn in pills above the states, so no state hides one.
Hovering an arrow or its label opens an overlay with each of its events: its source, trigger and
condition (when the description gives them) and how often it has been taken up to the position,
the last one marked. Clicking the arrow or its label pins the overlay and outlines its source and
target states (or the initial dot and final ring) until the next click elsewhere. Declaration order matters: a state declared out of flow order turns
ordinary transitions into shortcuts and back links. In focus mode a composite shows its children
only while it is on the active path (or picked), and the chart scrolls to the token.

## What will surprise you

- **Sending an event, moving the token, skipping an event and Stop do nothing to the run.** They
  are stubs that write a `[stub] …` line to the console: a replay cannot change.
- **Reloading the page resets the session** (position, breakpoints, watches); only the theme is
  kept.
- **In F, watches that name another process's data show `<not available>`.** Watches run against the
  focused process's data, and each process has its own (`passages` exists in an ExtractSection,
  `sections` in the product report).
- **Logs are kept only by the dev server.** `pnpm dev` serves `GET /runs`, `GET` and `PUT
  /runs/<name>.jsonl`. The built page has none: its executions work but say "log not saved", and
  no saved log is listed. `runs/` is git-ignored; `git add -f` a log worth keeping.
- **Changing `scripts/` needs a restart of `pnpm dev`.** The server rebuilds on changes under
  `src/` only; an old server keeps the old bundler (and fails to resolve the packages' `@/…`
  imports) and has no `/runs` endpoints.
- **Wall time in an execution is real time.** It starts at the first event; time spent paused or
  stepping stretches the chart, so "per event" reads better for a stepped execution.
- **A re-run compares event sequences per instance, not their interleaving.** Parallel workers
  may interleave differently from one run to the next without counting as a difference.
- **Descriptions and executions need the sibling prototype in place, installed.** `src/live/`
  imports `../process-explorer-a2ui/` (its packages, its engine, and through them its
  `node_modules`, e.g. `@statewalker/fsm`). Its files' `@/…` imports mean its own `src/`: the
  bundler, Vitest and `tsconfig.json` each resolve them that way. Move either project and the
  build fails with an unresolved import; the root `pnpm install` installs both.
- **The process UI window shows the engine now, not the playhead.** Stepping back through what is
  recorded does not change it, and a recorded run or a saved log has no window content (there is no
  engine). Reloading the debugger page loses its executions, so the window then says there is none.
- **Every process UI window shows the same surface**, and two debugger tabs would both answer it:
  the channel is per origin, not per page. Keep one debugger tab.
- **One React for both projects.** a2ui's renderer and its dependencies would otherwise bring their
  own React: the bundler resolves `react`/`react-dom` from this project for every file, and
  `tsconfig.json` maps their types the same way. Tailwind scans a2ui's `src/a2ui` and
  `src/components` (`@source` in `styles.css`), whose classes the popup uses.
- **Watch and console expressions run as JavaScript**, with the top-level keys of the process data
  in scope.

## Layout

```
src/process/      model.ts (process tree, recorded steps), product-report.ts (the sample + its run)
src/multi/        model.ts (multi-process runs: instances, merged steps, snapshots),
                  track-rows.ts (the rows of F's tracks: processes and states, open or closed),
                  product-report-runs.ts (4 process definitions, 3 scenario runs), session.ts (F's session),
                  hfsm.ts (an HFSM config level → a run with no steps)
src/live/         catalog.ts (process-explorer-a2ui packages, their levels as descriptions),
                  execution.ts (the package engine, recorded by a2ui's Recorder), log.ts (the
                  run builder over a2ui's log lines, src/core/recording/), store.ts (runs/ through the dev server), process-ui.ts (the process
                  UI as an A2UI surface on a port), process-ui-window.ts (the window's channel)
src/chart/        layout.ts (nested chart layout, edge routing), state-chart.tsx (SVG renderer)
src/debugger/     session.ts (commands, breakpoints, stack), panels.tsx (watch, breakpoints,
                  call stack, console for A and B), ui.tsx (actor colours, value tree, debug keys)
src/variants/     a-ide, b-devtools, c-time-travel, d-canvas, e-timeline, f-flame (+ f-flame-tracks,
                  f-state-view, f-execution)
src/app/          main.tsx (the switcher, or the process UI window), process-ui-view.tsx (the
                  window: a2ui's renderer on the channel), index.html
scripts/          bundle.mjs (Rolldown + Tailwind CLI, inlined into one page; `@/…` resolved per
                  project), dev.mjs (also keeps runs/), build.mjs
```
