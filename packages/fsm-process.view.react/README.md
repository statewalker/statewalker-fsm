# @statewalker/fsm-process.view.react

React views of the FSM process engine (`@statewalker/fsm-process.core`): the explorer's panels,
registered with `@statewalker/shared-views-react`. Specified in
[statewalker-root#650](https://github.com/statewalker/statewalker-root/issues/650) and built in
[#667](https://github.com/statewalker/statewalker-root/issues/667). Private until the engine's
first release.

## What it renders

The engine's explorer (`createExplorer`, fsm-process.core's README, "The explorer") serves one
actor its surfaces over the A2UI profile; this package draws them:

| Surface | Component | Shows |
|---|---|---|
| `library` | `ProcessLibrary` | the processes the person may start, each with a Start button |
| `start` | basic components | the Start form generated from the process's parameter schema |
| `runs` | `RunList` | the runs with their status and open requests, each with Open |
| `run` | `RunView` | one run, **process-centred** by default (each instance's active states with their descriptions, and the run's open requests, answerable), with the **graph view** as a second tab (each process's chart drawn by `@statewalker/fsm-viewer`, its active path highlighted) |

Requests are answered through the run's own state views: `RunView` asks the host for a
connection to them (`ExplorerHost.connectRun(run)`), and renders their surfaces with
shared-views-react, files included (uploads and sandboxed previews, through `transferFiles`).

The surface ids, component names, actions and data shapes come from the engine's explorer
contract (`EXPLORER_SURFACES`, `EXPLORER_COMPONENTS`, `EXPLORER_ACTIONS`, `ExplorerModels` in
`@statewalker/fsm-process.core`); this package defines none of them.

## Usage

```tsx
import { ClientStub } from "@statewalker/shared-views";
import { Explorer, transferFiles, type ExplorerHost } from "@statewalker/fsm-process.view.react";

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

## Tests

`pnpm test` (Vitest, happy-dom) drives the explorer against an engine in process: a Start form,
an approval, an upload, a file preview, an action, and the graph view.

## shared-views from source

`@statewalker/shared-views` and `@statewalker/shared-views-react` come from statewalker-shared's
sources (the catalog in `pnpm-workspace.yaml`), read, like fsm-process.core itself, through the
`source` export condition by the tests (`vitest.workspace-sources.ts` at the repository root) and
the type checker (`customConditions` in `tsconfig.json`).
