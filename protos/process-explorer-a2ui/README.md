# PROTOTYPE — process explorer over A2UI

Throwaway. It answers one question: **can the process explorer (engine, debugger, charts and the
process's own widgets) run as a backend that only streams A2UI messages, with a React/shadcn view
that only renders them?** It is the explorer of `../process-explorer`, rebuilt on React, Tailwind,
shadcn/ui and TypeScript, with every screen crossing a MessagePort. It runs in two
configurations: **browser only** (core and view in one page, joined by a `MessageChannel`) and
**browser-server** (the core on Node, the page as the view, joined by a WebSocket).

## The shape: a process-neutral core in src/, processes in src-processes/

`src/` (engine, debugger, A2UI, view) knows no process; `src-processes/` depends on `src/`, never
the reverse (`test/boundary.test.ts` fails on any import from `src/` that leaves it).

```
src/core/engine/        FSM runtime + layers (actions, triggers, ui, autopilot, viz). No UI at all.
  types.ts              the package contract: Level, StateConfig, WidgetDef, ProcessPackage
src/core/recording/     the execution log of a run: log.ts (JSONL lines, compareLogs), recorder.ts
                        (Recorder: attached to an engine, writes instances, steps, decisions, layer
                        switches and forced events; createReplayLayer: performs a log's decisions)
src/core/debugger/      the explorer backend: knows any package, never the DOM
  views.ts              engine state → A2UI trees: toolbar, debugger, chart, inspector, workspace
  explorer-backend.ts   takes a catalog of packages, owns the engine of the launched one, streams
                        the five surfaces, handles dbg.* and intent actions; records every run
                        (its `log`), a new log at each (re)start
src/a2ui/               the protocol and both of its ends
  protocol.ts           createSurface · updateComponents · updateDataModel · deleteSurface · action
  ui.ts                 the catalog as typed builders (what a surface may contain)
  surface-writer.ts     backend end: flatten a tree, send only changed components
  surface-store.ts      view end: apply messages, hold each surface's data model
  port.ts               MessagePortLike, and jsonPort: a byte pipe as a port of JSON values
  ws-port.ts            a WebSocket as a port (client and server side)
  channel.ts            backendChannel / viewChannel: the two ends over one port
  react/                the renderer: catalog.tsx (shadcn), state-chart.tsx, tree.tsx, document.tsx,
                        document-editor.tsx (Portable Text Editor, shadcn toolbar)
src/app/                the shell (panels by slot, theme, keys)
  browser-explorer.tsx  startBrowserExplorer(pkg): backend + view, joined by a MessageChannel
  main-client.tsx       browser-server page: the view only, connected to ws://<host>/a2ui
src/server/             explorer-socket.ts: serveExplorer(ws, pkg), one ExplorerBackend per socket,
                        disposed when it closes; explorer-server.ts: HTTP page + WebSocketServer

src-processes/          the processes, and where one meets the explorer
  product-report/       one process package (index.ts is its ProcessPackage)
    models.ts           the charts: the HFSM configs of each model level
    world.ts            its data; portable-text.ts the report document; services/ fake services
    handlers/           actions, triggers, intents, autopilot: what runs in each state
    ui/widgets.ts       its UI elements (A2UI trees built with src/a2ui/ui.ts, no React), which
                        region each goes to, and the workspace layout of its root state
  packages.ts           the catalog: the packages the explorer can launch, by key
  main-browser.tsx      the browser-only page: startBrowserExplorer(packageFor(location.search))
  session.ts            one browser-server session: serveExplorer(ws, PACKAGES, query's process)
  main-server.ts        the server: startExplorerServer with that session
```

A package sees the core only through its contract, `src/core/engine/types.ts` (with the handler
`Scope`), and the A2UI authoring side, `src/a2ui/ui.ts` + `protocol.ts` (the catalog builders its
widgets return, and their node type).

```
 ProcessPackage ─┐                 MessagePort (A2UI messages)
 (product-report)   ├─> ExplorerBackend ── createSurface / updateComponents ──> SurfaceStore ─> shadcn catalog
 engine + layers ┘   (core/debugger) <──────────── action {name, context} ──── React view

 browser only:     port1 ══ MessageChannel (structured clone) ══ port2
 browser-server:   jsonPort(ws, Node) ══ WebSocket, one JSON per message ══ jsonPort(WebSocket, page)
```

## How to run it

1. `pnpm install` and `pnpm --filter "./packages/*" build` at the repository root
2. `pnpm dev` serves the browser-only page on http://localhost:5390/ (`PORT=…` to change);
   `pnpm dev:server` serves the browser-server configuration on the same port, the core running
   in the dev process. Both rebuild when a file under `src/` or `src-processes/` changes and reload the open page; a
   failed rebuild prints the error and keeps the last good build. In server mode a rebuild
   re-imports the session module and closes the open sockets, so every page reloads into a new
   session.
3. `pnpm test` — 79 headless tests: the dependency rule above, the engine and its layouts, the product-report runs, the explorer driven only by
   A2UI actions over a `MessageChannel` (including an edit of the report), one full run over a
   real WebSocket.
4. `pnpm build` writes `dist/process-explorer.html` (browser only, one self-contained file of
   about 1.4 MB: open it directly), and `dist/server.mjs` + `dist/client.html` (browser-server).
   `pnpm start` runs the server on http://localhost:5391/ (`PORT=…`); each page load is a
   session of its own.
5. `pnpm typecheck`, `pnpm check` (Biome). The select in place of the title launches another
   package of the catalog (a new engine at its deepest level). The browser-server page forwards the
   query on its socket.

The page opens on L2 with the process **loaded paused**: nothing has run yet. Entering the first
state is the run's first event, **Start**, held like any other (the chart marks the initial arrow
as the next transition). The same holds after **Restart**, a model-level switch or an applied
model, and for each sub-process born while paused. **Resume** (F8) runs it, **Step** (F9/F10)
lets one event of the selected process through (the first Step enters the first state), **Restart** (Ctrl+R), breakpoints on/off
(Ctrl+F8). Turn on the **Process chart** layer to get the chart and the inspector. Theme and dark
mode sit at the top right and are kept in the URL (`?theme=violet&dark=1`).

## Why it is the way it is

- **Nothing but messages crosses, over a MessagePort.** Backend and view each get one
  `MessagePortLike`; nothing else is shared. In one page it is a real `MessageChannel` port
  (structured clone, asynchronous), so the browser-only build already behaves like a remote one.
  For the server, `ws-port.ts` turns a WebSocket into the same shape: `@statewalker/webrun-streams-ws`
  gives a byte pipe over the socket, `jsonPort` puts one JSON value in each message. The entries
  differ only in which port they build.
- **Two streams, not RPC.** A2UI is server messages one way and actions the other, with no
  replies, so the channel posts messages directly; webrun's duplex/RPC layers would add framing
  and request ids that nothing here uses. The two directions never share a shape (`action` vs
  `createSurface`/…), so no envelope is needed either.
- **A session per socket.** The server makes an `ExplorerBackend` for each connection and disposes
  it when the socket closes; a reload is a new session. Sessions share nothing, which keeps the
  server stateless between page loads.
- **The debugger is a surface author too, not a React app.** Its tree, event cards, nested state
  panels and charts are A2UI trees from `views.ts`. Process widgets and debugger screens go through
  one renderer, so a future agent-side debugger needs no new client code.
- **Processes carry no UI code.** A package's widgets return component trees built from
  `ui.ts`; a control's action is `intent(name, ...args)`. The backend adds the mount and appends
  the control's value (typed text, chosen option, a citation's `[doc, page, quote]`, arrays
  spread), then calls the same intent the autopilot calls.
- **Author whole trees, send diffs.** Views re-author every surface on each engine change.
  `flatten` gives each node a stable id (its position, or its own `id`), and the writer sends only
  components whose JSON changed, so a running process streams a few badges, not screens.
- **Typing stays local.** A text field bound to the data model (`{ path }`) never round-trips;
  the button that reads it resolves the binding when pressed (redraft note, chat, model JSON). A
  field with a literal value sends its action on blur or Enter.
- **The report is edited in place, and sent whole.** At the Review report stop the `Document`
  carries an `edit` action and renders as a WYSIWYG editor (`@portabletext/editor`, toolbar of
  shadcn toggles: paragraph, H1, H2, bold, italic). After each pause in typing (400 ms) or on blur
  it sends the whole document as `[blocks]` to the `editReport` intent: wrapped, since an intent
  gets an array value spread into its arguments. The editor owns the text while mounted and
  ignores the backend's echo of its own edits; a new report version (`revision`) replaces it. The
  widget knows the stop is on through `active("ReviewReport")`: a stage widget can ask which of
  its steps is active. Elsewhere the same blocks render read-only, citations numbered.
- **Charts are statewalker layout, theme paint.** `StateChart` lays out with
  `@statewalker/fsm-charts` (`buildFlatCharts`) and draws SVG with theme tokens only: the theme's
  primary marks the active state, possible events (dashed) and the held event the run takes next
  (solid, click to release), `--chart-1` warnings,
  `--chart-2` user stops, the foreground the last event taken, `--accent` visited states. Two
  icons mark a state's kind wherever it is drawn (chart, panel, tree): a person for a state that
  waits for the user (form, review, confirmation), a fork for one that spawns sub-processes, and
  sparkles for a state the selected model level adds to the level before.
- **Every arrow is labelled, entries included.** A group is entered by its default rule
  (`["", "*", First]`, labelled `*`) or by an event-specific entry (`["", e, Child]`); the entries
  into one child share an arrow like any other ("5 events" into `Run control`), and a single one
  shows its event. An entry's events are described by the nearest enclosing state that declares
  them (they come from outside the group). Clicking `*` releases the Start when it is held;
  otherwise it only picks the arrow.
- **One arrow per source and target, however many events take it.** A router with nine events
  into one group would otherwise draw nine parallel arrows and nine labels. Events from one state
  to the same target share an arrow labelled "N events". Every label, a single event's included,
  opens the same list on hover (name and condition of each event, room for more per event later);
  clicking pins it, and clicking an event there shows it in the Events panel (or
  releases it when it is the held one). The arrow takes the strongest state of its events (held,
  possible, last taken) and the sum of their counts. The models keep one transition per event: the
  grouping is the chart's, never the config's.
- **Labels sit centred on their arrows.** Dagre's default puts a label beside its line and shifts
  it there only after spacing the graph; a self-loop's label, spaced as a node of its own, then
  lands on the neighbouring label ("Parts unwritten" over "2 events" in `Content writing`). Centred
  labels (`labelpos: "c"`) stay in the room dagre reserved for them. `test/chart-layout.test.ts`
  lays out every chart of every level and fails on any label touching another label or a state.
- **Clicking a label picks its transition; clicking a state focuses it.** A picked arrow is drawn
  dotted in the theme's primary, its source and target with a dotted primary border, until its
  label is clicked again or anything outside the label and its event list is pressed (the pick is
  the chart's own state, not the backend's). A state clicked on
  a chart, in the tree or in the call stack is inspected, in two moves: every chart on its path
  centres, in its own horizontal scroll, the state of the path it draws (the root chart its
  top-level ancestor, … the parent chart the state itself, with the inspected outline); then the
  state's own panel scrolls into view vertically. No chart moves the page up or down. The active
  state is centred the same way after each transition. A long event list scrolls inside its popover,
  at most 30% of the window high, kept between 300 and 450 px (a short glance, not a page), and
  never taller than the room below (or above) its label.
- **The explorer launches a package; a package does not bring the explorer.** The backend gets
  the whole catalog and the key to load first, and the Process select swaps the package under the
  same debugger (its engine stopped, a new one loaded); nothing in `src/` names a package. With a
  catalog of one the title is plain text.
- **Only the viewer's concerns live in the shell.** Theme, dark mode and panel sizes are not the
  backend's business; which panels exist is: chart and inspector surfaces are created and deleted
  with the chart layer, and the shell lays out whatever surfaces exist.
- **The workspace layout is a UI handler of a state, streamed like a widget.** A widget names its
  region (`panel`, `"main"` by default); a package maps state keys to layouts
  (`handlers.layouts`), each a function from regions of cards to an A2UI tree. The deepest active
  state with a layout arranges the workspace (the root's once the run has ended); without one the
  cards stack in a column. A user stop comes first in its region. The product report puts one layout
  on its root, `ProductReport`: the main view (template, TOC, report) beside a side panel of its tools
  (the review stop, the chat, the document viewer), a `Split` that stacks when the pane is
  narrow (a container query: the pane is resizable, the window is not the measure). A stage that
  wants a different arrangement adds its own entry, and it wins while the stage is active.

## What will surprise you

- **A closed connection shows a red banner** ("The connection to the server is closed. Reload the
  page to start a new session."), and the page keeps the last screens but no longer reacts. If the
  server is down at load, the page says "Cannot reach the explorer server at ws://…". The session
  is gone either way: a reload starts the process again.
- **Messages sent the moment a socket opens would be lost** if the port delivered them before the
  view subscribed (the server sends three surfaces at once). `jsonPort` queues, like a
  MessagePort, until `start()`, which the channel calls when it subscribes.
- **Citations are not numbered while editing.** The editor draws a citation per annotation and
  cannot know its place in reading order; the read-only view numbers them.
- **A blank page with "SyntaxError: Unexpected end of input" means an inlined script broke.** The
  bundle is inlined in a `<script>`; `</script`, `<!--` and `<script` inside the code (the editor
  carries all three in strings and regexes) are written as `\x3C…` by `scripts/bundle.mjs`. The dev
  server injects its reload script before the *last* `</body>`, since the code contains one too.
- **Open/closed state of tree nodes and panels is the backend's.** A click sends `dbg.toggle`
  with what the view shows; folding lags by one message. Sections inside process widgets keep
  their state locally.
- **When the run ends, the workspace shows the package's ended widgets** (report + viewer), not
  the Deliver widget: nothing is mounted once no state is active.
- **A breakpoint stops the run *in* the state:** its actions run on entry; the event they lead to
  waits. Workers stop when their parent state is left.
- Move the step to another group or reorder its members.
- **`pnpm check` reports warnings** for non-null assertions in the product-report domain code, where
  the code relies on data that always exists (a requirement from a fixed list, a delivered file
  after Deliver).

## Reference

| Action | Context | Effect |
| --- | --- | --- |
| `dbg.resumeAll` / `dbg.pauseAll` / `dbg.toggleRun` | — | every run leaves / enters debug mode |
| `dbg.step` | — | one event of the selected run |
| `dbg.release` / `dbg.force` | `run`, `proposal` / `event` | commit a held event / fire one |
| `dbg.bp` | `path`, or `chartPath` + `key` | toggle a breakpoint |
| `dbg.select` / `dbg.inspect` | `run` (+ `path` or `chartPath` + `key`) | select a run / inspect a state |
| `dbg.level` / `dbg.layers` / `dbg.preset` / `dbg.pace` | `value` | model level, layer set, preset, latency |
| `dbg.applyModel` | `run`, `value` (JSON) | replace the config and restart |
| `intent` | `mount`, `intent`, `args`, `value?`, `clear?` | a process widget's control |

Surfaces: `toolbar` (top), `debugger` (left), `chart` (centre), `workspace` (bottom),
`inspector` (right). Catalog: Column, Row, Card, Section, Text, Code, Badge, Button, TextField,
Checkbox, Select, ToggleGroup, Tabs, Table, Alert, KeyValue, Document, Download, Tree, StateChart,
Split.
