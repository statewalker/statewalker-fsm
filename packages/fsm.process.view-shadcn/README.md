# @statewalker/fsm.process.view-shadcn

React views of the FSM process engine (`@statewalker/fsm.process`): the explorer's panels,
registered with the React renderer of view-object surfaces (`@statewalker/webrun-views-react`). Specified in
[statewalker-root#650](https://github.com/statewalker/statewalker-root/issues/650) and built in
[#667](https://github.com/statewalker/statewalker-root/issues/667).

## What it renders

The engine's explorer (`createExplorer`, fsm.process's README, "The explorer") serves one
actor its surfaces over the A2UI profile; this package draws them:

| Surface | Component | Shows |
|---|---|---|
| `library` | `ProcessLibrary` | the processes the person may start, each with a Start button |
| `start` | basic components | the Start form generated from the process's parameter schema |
| `runs` | `RunList` | the runs with their status and open requests, each with Open |
| `run` | `RunView` | one run, **process-centred** by default (each instance's active states with their descriptions, and the run's open requests, answerable), with the **graph view** as a second tab (each process's chart drawn by `@statewalker/fsm-viewer`, its active path highlighted) |

Requests are answered through the run's own state views: `RunView` asks the host for a
connection to them (`ExplorerHost.connectRun(run)`), and renders their surfaces with
the renderer, files included (uploads and sandboxed previews, through `transferFiles`).

Each instance of a run has a download of its files (its data and inputs) as one zip or tar.gz
archive, which the engine makes on the fly (statewalker-root#649). It shows when the host has
`ExplorerHost.openArchive(run, uri, format)`; `connectionHost(engineConnection)` has it, over the
transfer streams of the run's connection (`fileTransfersClient(port).openArchive`). The page
gathers the streamed bytes into a Blob it saves.

The surface ids, component names, actions and data shapes come from the engine's explorer
contract (`EXPLORER_SURFACES`, `EXPLORER_COMPONENTS`, `EXPLORER_ACTIONS`, `ExplorerModels` in
`@statewalker/fsm.process`); this package defines none of them.

## Usage

```tsx
import { ClientStub } from "@statewalker/webrun-views";
import { Explorer, transferFiles, type ExplorerHost } from "@statewalker/fsm.process.view-shadcn";

const client = new ClientStub("page").connect(connectExplorer(worker)); // serveExplorer in the Worker
const host: ExplorerHost = {
  connectRun(run) {
    const port = connectViews(worker, run); // serveViews(self, views, actor, { files }) in the Worker
    const transfers = transferFiles(port);
    return { port, files: transfers.files, close: () => transfers.close() };
  },
};
<Explorer client={client} host={host} />;
```

- `Explorer` lays out the four surfaces; `explorerRegistry()` gives the registry (basic components
  and the panels) for apps that place the panels themselves (`explorerComponents`, `ViewsSurface`).
- `StateChart` draws a chart with an active path on its own.
- The engine's side must let a run's views listen before it starts the port for file transfers
  (a port started earlier drops the client's hello): `serveViews` with `files` does.

## Styles: Tailwind v4 and shadcn/ui

The components draw with [shadcn/ui](https://ui.shadcn.com/) (new-york, Radix) on Tailwind CSS v4,
as the platform's renderer does, following shadcn's rules (forms compose `Field` and `FieldSet`,
callouts are `Alert`s, empty states `Empty`, statuses `Badge`s, semantic tokens only): the
primitives of the shared kit, `@statewalker/ui.view.shadcn`, and, where the kit has none, the
components in `src/ui/`, added with `shadcn add` and their imports pointed at the kit (Alert,
Badge, Checkbox, Empty, Field, NativeSelect, RadioGroup, Spinner, Table, Toggle, ToggleGroup;
the gaps are filed as statewalker/statewalker-platform#203–#207). No component ships CSS of its
own: the host compiles Tailwind over this package's sources and brings the theme tokens.

```css
@import "tailwindcss";
@import "@statewalker/fsm.process.view-shadcn/theme.css"; /* the tokens, light and .dark; or the host's own */
@import "@statewalker/fsm.process.view-shadcn/styles.css"; /* @source of this package and the kit */
```

Dark mode is the `.dark` class on an ancestor (the page's `<html>`). `ThemeSelect` (System,
Light, Dark) and `useTheme()` set it from a pick remembered in the browser, or from the system's
colour scheme; `applyTheme(readTheme())` before the first render avoids a flash of the other
theme. The end-to-end tests' page (`test/e2e/page/styles.css`) is built this way with the
Tailwind CLI.

## Tests

`pnpm test` (Vitest, happy-dom) drives the explorer against an engine in process: a Start form,
an approval, an upload, a file preview, an action, and the graph view; and the debugger's panels,
each control of them one of the shared components (`test/shared-components.test.tsx`).

`pnpm test:e2e` (Vitest and Playwright, Chromium) is what needs a browser's layout: the timeline
over DocSite's registered run on a Node host (`test/e2e/timeline.e2e.ts`), zoomed with Ctrl +
wheel and its buttons, no two labels on a row overlapping. Its page (`test/e2e/page/`) shows the
Run control and Timeline panels of the run in its URL.

The explorer and debugger apps that drew with these views moved to statewalker-platform, as its
processes application
([apps/processes](https://github.com/statewalker/statewalker-platform/tree/main/apps/processes),
statewalker/statewalker-fsm#470), which draws panels of its own.

## The renderer

The surfaces are drawn by `@statewalker/webrun-views-react` (statewalker/statewalker-root#800),
which renders the view objects of `@statewalker/webrun-views` on `@a2ui/web_core` with shadcn/ui,
the same look as this package. The explorer's and the debugger's panels are components registered
with its registry (`explorerRegistry()`, `debuggerRegistry()` over `createRegistry()`); `PanelSurfaces`
draws a surface's outer Card flat where the surface is already a panel. This package has no
renderer of its own: changes to it are made in statewalker/webrun-views. Its sources are among
the Tailwind `@source`s of `styles.css`.

`@statewalker/fsm.process` is read, like the other workspace packages, through the `source`
export condition by the tests (`vitest.workspace-sources.ts` at the repository root) and the type
checker (`customConditions` in `tsconfig.json`).
