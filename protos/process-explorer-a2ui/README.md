# PROTOTYPE — process explorer over A2UI

Throwaway. It answers one question: **can the process explorer (engine, debugger, charts and the
process's own widgets) run as a backend that only streams A2UI messages, with a React/shadcn view
that only renders them?** It is the explorer of `../process-explorer`, rebuilt on React, Tailwind,
shadcn/ui and TypeScript, with every screen crossing a JSON channel.

## The shape: a process-neutral core, a renderer, and processes plugged in

```
src/core/engine/        FSM runtime + layers (actions, triggers, ui, autopilot, viz). No UI at all.
  types.ts              the package contract: Level, StateConfig, WidgetDef, ProcessPackage
src/core/debugger/      the explorer backend: knows any package, never the DOM
  views.ts              engine state → A2UI trees: toolbar, debugger, chart, inspector, workspace
  explorer-backend.ts   owns the engine, streams the five surfaces, handles dbg.* and intent actions
src/a2ui/               the protocol and both of its ends
  protocol.ts           createSurface · updateComponents · updateDataModel · deleteSurface · action
  ui.ts                 the catalog as typed builders (what a surface may contain)
  surface-writer.ts     backend end: flatten a tree, send only changed components
  surface-store.ts      view end: apply messages, hold each surface's data model
  channel.ts            in-page transport; every message is JSON-serialised
  react/                the renderer: catalog.tsx (shadcn), state-chart.tsx, tree.tsx, document.tsx
src/processes/product-report/  one process package: models, actions, triggers, intents, autopilot,
                             fake services, and widgets.ts (its UI as A2UI trees: no React)
src/app/                the shell (panels by slot, theme, keys) and main.tsx, the only place a
                        package meets the explorer
```

```
 ProcessPackage ─┐                         A2UI messages (JSON)
 (product-report)   ├─> ExplorerBackend ── createSurface / updateComponents ──> SurfaceStore ─> shadcn catalog
 engine + layers ┘   (core/debugger) <──────────── action {name, context} ──── React view
```

## How to run it

1. `pnpm install`
2. `pnpm dev` serves the page on http://localhost:5390/ (`PORT=…` to change). It rebuilds when a
   file under `src/` changes and reloads the open page; a failed rebuild prints the error and
   keeps the last good page.
3. `pnpm test` — 29 headless tests: the engine, the product-report runs, and the explorer driven only
   by A2UI actions.
4. `pnpm build` writes `dist/process-explorer.html`, one self-contained file (about 0.9 MB).
   Open it, or serve `dist/` (`python3 -m http.server -d dist`).
5. `pnpm typecheck`, `pnpm check` (Biome).

The page opens on L2 with the process **loaded paused**. **Resume** (F8) runs it, **Step**
(F9/F10) lets one event of the selected process through, **Restart** (Ctrl+R), breakpoints on/off
(Ctrl+F8). Turn on the **Process chart** layer to get the chart and the inspector. Theme and dark
mode sit at the top right and are kept in the URL (`?theme=violet&dark=1`).

## Why it is the way it is

- **Nothing but messages crosses.** The backend and the view share only `channel.ts`, which
  serialises every message to JSON and delivers it asynchronously. Whatever works here works over
  a socket or a worker; replacing `createLocalChannel` in `main.tsx` is the whole move.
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
- **Charts are statewalker layout, theme paint.** `StateChart` lays out with
  `@statewalker/fsm-charts` (`buildFlatCharts`) and draws SVG with theme tokens only: the theme's
  primary marks the active state and possible events, `--chart-1` held events (click to release),
  `--chart-2` user stops, the foreground the last event taken, `--accent` visited states.
- **Only the viewer's concerns live in the shell.** Theme, dark mode and panel sizes are not the
  backend's business; which panels exist is: chart and inspector surfaces are created and deleted
  with the chart layer, and the shell lays out whatever surfaces exist.

## What will surprise you

- **The report is read-only.** The original's Portable Text editor is not a shadcn component, so
  the `Document` catalog item renders the same blocks (citations clickable, numbered) without
  editing. The `editReport` intent still exists; nothing calls it.
- **Open/closed state of tree nodes and panels is the backend's.** A click sends `dbg.toggle`
  with what the view shows; folding lags by one message. Sections inside process widgets keep
  their state locally.
- **When the run ends, the workspace shows the package's ended widgets** (report + viewer), not
  the Deliver widget: nothing is mounted once no state is active.
- **A breakpoint stops the run *in* the state:** its actions run on entry; the event they lead to
  waits. Workers stop when their parent state is left.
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
Checkbox, Select, ToggleGroup, Tabs, Table, Alert, KeyValue, Document, Download, Tree, StateChart.
