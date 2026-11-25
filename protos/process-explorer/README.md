# PROTOTYPE — product report process explorer

Throwaway. It answers one question: **can the report process run as explicit FSM stages, its
behaviour loaded as independent handler sets (actions, triggers, UI, autopilot), and be inspected
with a chart and a debugger that can be added or removed?**

## Layout: a generic engine, a generic explorer, one process package

```
src/engine/            generic, no DOM, knows nothing about product reports
  runtime.js           ProcessEngine + Run: FsmProcess per run, layers per state entry, event gate, workers
  layers.js            one layer factory per handler kind: actions, triggers, ui, autopilot, viz, debugger
  load.js              loadProcess(pkg, options) → engine;  runToEnd(pkg, options) for headless runs
src/explorer/          generic page: renders any process package
  app.js               top bar (levels, layers, presets, debugger), left tree, right inspector, workspace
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

1. `pnpm install`
2. `pnpm test` — 19 headless tests.
3. `pnpm build` writes `process-explorer.html`, a single file that opens by double-click.

The page opens on L2, not started, with the app running on its own (actions, triggers, UI and
autopilot on; chart and debugger off; pace 150 ms): press **Start**. Pick a model level, toggle
layers or pick a preset ("Debug everything", "App only",
"Charts only", "Actions only", "Automatic run"), then step. With the debugger on, a proposed event
waits on the chart in orange; click it, or **Release** it in the Events tab, which shows its
trigger, its condition and the facts behind it. The left tree lists states and, under each state
that started them, its workers; select a worker to see its own chart.

## Why it is the way it is

- **Actions observe, triggers decide.** An action posts `done {result}`; a trigger turns that
  signal (or a user `intent`) into `{event, facts}`. With triggers off, actions still run and the
  user fires events by hand; switching triggers on later replays the signals already posted.
- **Every handler kind is a layer, activated per state entry.** Leaving a state deactivates its
  handlers; switching a layer on mid-run attaches it to the states already on the stack.
- **No layer touches the DOM.** Viz keeps `run.viz`, the debugger `run.gate`, UI a list of mounted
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
- At L0/L1, requirements are **assumed**, as in today's process; only L2 asks the user.
- The report editor is editable only at *Review report*; elsewhere it is read-only. Every edit is
  the `editReport` intent (no event). **Request revision** re-extracts the marked parts and
  re-assembles a new document version: manual edits made before it are discarded.
- While the cursor is in the editor, the widgets below the charts stop re-rendering (so typing is
  not interrupted); the "N edit(s)" count catches up once focus leaves the editor.
- The page is about 1.1 MB: React and the editor are inlined to keep it a single file.
- **Model → Apply** restarts with the edited JSON; a new state key has no handlers until code
  for that key exists.
