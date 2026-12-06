# PROTOTYPE — product report process explorer

Throwaway. It answers one question: **can the report process run as explicit FSM stages, its
behaviour loaded as independent handler sets (actions, triggers, UI, autopilot), and be inspected
with a chart and a debugger that can be added or removed?**

## Layout: a generic engine, a generic explorer, one process package

```
src/engine/            generic, no DOM, knows nothing about product reports
  runtime.js           ProcessEngine + Run: FsmProcess per run, layers per state entry, event gate, workers
  layers.js            one layer factory per handler kind: actions, triggers, ui, autopilot, viz
  load.js              loadProcess(pkg, options) → engine;  runToEnd(pkg, options) for headless runs
src/explorer/          generic page: renders any process package
  app.js               top bar (levels, layers, presets), left debugger, right inspector, workspace
  panels.js            nested state panels (fsm-viewer style): each state holds its chart and its children
  chart.js             one chart per composite state (fsm-charts layout)
src/product-report/    the process package the engine and explorer load
  index.js             { levels, newWorld, createServices, handlers: { actions, triggers, ui, intents, autopilot } }
  models.js            the process configs: L0 stages · L1 steps · L2 parallel workers + user stops
  actions.js           real operations on data, through the services port; post what they observed
  triggers.js          map observations and user intents to events, with the facts behind them
  ui.js / intents.js   widgets per state, and the user actions they (and the autopilot) perform
  portable-text.js     the report as a Portable Text document, and its markdown (React-free)
  report-editor.jsx    the report in the Portable Text Editor: a browser-only page host (React)
  main.js              browser entry: the package plus its hosts
  autopilot.js         a scripted user for headless runs
  services/            the services port, faked over invented fixtures
test/engine.test.js    each layer alone and in combination, on a tiny Order process
test/product-report.test.js  full runs at every level, a stop at a user state, the checks
```

## How to run it

1. `pnpm install` and `pnpm --filter "./packages/*" build` at the repository root
2. `pnpm test` — 24 headless tests.
3. `pnpm build` writes `process-explorer.html`, a single file that opens by double-click.

The page opens on L2 with the process **loaded paused**, as a debugger loads a program: the
first event waits. The app's layers are on (actions, triggers, UI, autopilot), the chart is off,
pace 150 ms. Pick a model level, toggle layers or pick a preset ("Debug everything", "App only",
"Charts only", "Actions only", "Automatic run").

The left pane is the debugger, laid out like a browser's sources panel:

- **Toolbar** — ▶ **Resume** (F8): every process runs on its own until a breakpoint; ⏸ **Pause**
  (F8 again): every process stops at its next event, workers spawned meanwhile are born paused;
  ⤼ **Step** (F9 or F10): one event of the selected process goes through and it stays paused;
  ↻ **Restart** (Ctrl+R): start again, paused; ⊘ deactivates breakpoints (Ctrl+F8). The status at
  the right says *Paused*, *Running*, *Paused at a breakpoint (n)* or *Ended*.
- **Processes** — the states of the root process and, under each state that started them, its
  workers. A paused process has a ▶ that resumes only it. Select a worker to see its own chart.
- **Call stack** — the selected process's active states, innermost first, then the process that
  spawned it. Click a frame to inspect the state.
- **Breakpoints** — every breakpoint as a tree: the process type, then the states that hold it,
  in chart order. Its dot removes it; a name shows that state in the tree and the chart.
- **Events** — the selected process's held events (with the trigger, the condition and the facts
  behind each: **Release** lets one through) and every possible event (**Force** fires it).

**Breakpoints.** The dot before a state's name — in the tree, on a chart node, on a panel — sets a
breakpoint (red). A process that enters that state switches to debug mode on its own: the page
selects it and opens its events. Every other process keeps its mode, the parent included.

## Why it is the way it is

- **Actions observe, triggers decide.** An action posts `done {result}`; a trigger turns that
  signal (or a user `intent`) into `{event, facts}`. With triggers off, actions still run and the
  user fires events by hand; switching triggers on later replays the signals already posted.
- **Every handler kind is a layer, activated per state entry.** Leaving a state deactivates its
  handlers; switching a layer on mid-run attaches it to the states already on the stack.
- **Execution control is the engine's, not a layer's.** One flag per run, `run.debugging`, makes
  `propose` hold events. `pause()` sets it on every run (and on runs born while paused), `resume()`
  clears it, `run.step()` lets one event through, a breakpoint sets it on one run. A layer could be
  switched off and silently let everything through; pause and resume must always mean the same.
- **A breakpoint pauses one run, not the page.** A breakpoint is a state path in one config (`PartExtraction/CheckCitations`), so it applies to
  every worker of that type, as a breakpoint on a line applies to every call.
- **No layer touches the DOM.** Viz keeps `run.viz`, UI a list of mounted
  widget descriptors — so every layer is testable in Node, and the page is optional.
- **Actions only see the services port.** A real `createServices` runs the same process on real
  data; the checks behind the events run unchanged.
- **The autopilot uses the UI's intents.** A headless run presses the same buttons a person would.
- **The report is a Portable Text document, not a string.** Assemble builds it: one `h2` block per
  section, and each cited clause carries a `citation` annotation `{ doc, page, quote }` instead of
  a `[n]` marker. The editor numbers citations on screen; Deliver serialises the same document to
  markdown with one footnote per citation (`@portabletext/markdown`). So what the user edits at
  *Review report* is exactly what gets delivered, and a citation stays attached to its clause
  through edits.
- **React stays out of the package's Node path.** Widgets render HTML; a widget that needs a live
  component leaves a `[data-host]` placeholder, and the page fills it with a host from
  `pkg.hosts`, which only `main.js` supplies. The host's element is moved, not rebuilt, on every
  re-render, so the editor keeps its selection and history.

## What will surprise you

- An event no transition handles is logged as `ignored`. Forcing an outer event exits the inner
  states, as the engine does.
- Workers stop when their parent state is left; a forced event during extraction leaves parts
  half done.
- A breakpoint stops the run *in* the state: the state's actions still run on entry, and the
  event they lead to is what waits. A paused worker leaves its parent waiting too, since the
  parent's state ends only when all its workers end — but the parent is not in debug mode.
- Worker states appear in the tree only once workers exist; to break in a worker before it
  starts, set the breakpoint in an earlier run's worker — breakpoints survive **Restart**.
- At L0/L1, requirements are **assumed**, as in today's process; only L2 asks the user.
- The report editor is editable only at *Review report*; elsewhere it is read-only. Every edit is
  the `editReport` intent (no event). **Request revision** re-extracts the marked parts and
  re-assembles a new document version: manual edits made before it are discarded.
- While the cursor is in the editor, the widgets below the charts stop re-rendering (so typing is
  not interrupted); the "N edit(s)" count catches up once focus leaves the editor.
- The page is about 1.1 MB: React and the editor are inlined to keep it a single file.
- **Model → Apply** restarts with the edited JSON; a new state key has no handlers until code
  for that key exists.
