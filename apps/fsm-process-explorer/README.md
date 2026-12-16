# FSM process explorer (private app)

People browse the process library, start processes from forms generated from their parameter
schemas, see the runs with their status and open requests, and answer them in a browser
([statewalker-root#667](https://github.com/statewalker/statewalker-root/issues/667)). Not
published.

- **Its engine runs on any runtime.** The page finds it with `locateEngine` and reaches it through
  one connection (`connectEngine`, the engine's `EngineConnection`): the page's own Worker when the
  page is served alone, or a host that served the page with an `engine.json` beside it (a Node
  host's `serveEngine`, or a workerd host), over one WebSocket. `?engine=<ws URL>` points the page at another engine.
- **On workerd the apps have two hosts.** The default is `workerd/runs-host.ts`, one Durable Object
  per run (statewalker-root#770, statewalker-fsm#392): the run directory (`RunDirectory`) serves
  the explorer and the engine API at `connect`, and each run's own object (`RunObject`) its views
  and debugger at `runs/<run>/connect`; its `engine.json` names both (`runs`), and the connection
  opens a run's WebSocket with the run's first port. The second shape is `workerd/host.ts`, one
  Durable Object hosting the whole engine (`EngineObject`), for a single-tenant deployment; it is
  the host CellB runs. Both let only the host's own pages connect (`workerd/connect.ts`). The run
  objects were made the default on local workerd measurements (statewalker-fsm#392); confirming
  them on Cloudflare waits for a deployment.
- **In the browser setup the engine runs in a page Worker** (`src/engine.worker.ts`, the browser host of
  statewalker-root#665, `createBrowserEngineHost` of the engine): OPFS run store, page-lifetime clock, one Web Lock per run taken before a
  run starts or resumes and released when it ends, history and state views, the engine API and
  the explorer (`createExplorer`). The sample library (`processes/`) is built at build time into
  `library.json` and published at start; then the runs an earlier page load left running are
  resumed (`resumeRunning`), except those another tab holds.
- **The page** (`src/main.tsx`) renders `Explorer` from `@statewalker/fsm.process.view-shadcn`:
  the explorer's surfaces over one MessagePort (`connectExplorer` / `serveExplorer`), and each
  run's state views and file transfers over another (`connectViews` / `serveViews` with `files`).
  The Worker keeps the page's requests until its engine is ready (`src/buffered-source.ts`).
- **The library file** (`library.json`) is written and read only by `src/library-file.ts`. It reuses `fsm-viewer` and
  `fsm-charts` through the graph view.

## Run it

```sh
pnpm dev            # builds into dist/ and serves it on http://localhost:5173
pnpm dev --library ../../packages/fsm.process/examples/processes
                    # the same with fsm.process's example processes as its library
pnpm build          # minified build into dist/
pnpm test:e2e       # builds into a temporary folder and drives it in Chromium (Playwright)
pnpm test:examples  # the same with fsm.process's example processes, each run to its end
```

`build.mjs` bundles with esbuild, reading every workspace package from its
sources (the `source` export condition); fsm-viewer's workspace dependencies come from their
`dist` (`pnpm --filter "@statewalker/fsm-viewer..." run build`). Locally the end-to-end tests need
Playwright's Chromium (`pnpm exec playwright install chromium`). CI runs them in
`.github/workflows/explorer-e2e.yml`.

## Tests

The end-to-end suite runs once per runtime of `test/runtimes.ts`
(`FSM_RUNTIMES=browser,node,workerd-runs,workerd`, all by default): the page's Worker on OPFS
behind a static server, a Node host (`createNodeHost`, fresh home per test) behind `serveEngine`,
the apps' default workerd host of one object per run in Miniflare (`workerd-runs`,
`workerd/runs-host.ts`, fresh storage per test), and the second workerd host of one engine object
(`workerd`, `workerd/host.ts`). Tests of OPFS itself and of Web
Locks between tabs run in the browser only. The debugger's suite uses the same runtimes.

Two more runtimes run the engine object's workerd host (`workerd/host.ts`) on [CellB](https://github.com/statewalker/cellb.dev):
`cellb`, in a Node process of its own (`test/cellb.ts`), and `cellb-browser`, in a tab of the test's
browser context (`test/cellb-browser.ts`): the engine object in a cell on OPFS, CellB's router as the
origin's ServiceWorker, the app served by the project and its WebSocket routed through the
ServiceWorker. They exist only where CellB does: `FSM_CELLB` names the module of CellB's Node entry (a
built `@statewalker/cellb/node`; its browser modules are read beside it), or the package is
installed. This repository's CI does not run them. cellb.dev's CI runs both apps' suites and the
examples on each against this repository's `main`:

```sh
FSM_CELLB=../cellb.dev/packages/cellb/dist/node.js FSM_RUNTIMES=cellb,cellb-browser pnpm test:e2e
```

The runtime makes each test's browser context (`startRuntime(name, app, { browser })`):
cellb-browser's host tab lives in it. Starting a host tab takes about 0.7 s, so a spare one is
made while a test runs, and the suite's setup makes the first (`prepareRuntime`).

`test/units.test.ts`: the buffered source and the library file.


`test/e2e.test.ts`, each test in its own browser context (its own OPFS): the library and a Start
form (a required parameter refused, then an enum and a boolean); requests of every kind (questions
with a choice, a files request refusing a type it does not accept and uploading one it does, a
sandboxed preview of a file the run shows, an approval); a decline with a reason; a run's sub-processes (`Pair`: two `Hello`s) each answered; the graph view
with the active state; a run terminated; runs kept across a reload; a run left running by a restart of its engine resumed and its
request answered; a run another tab holds skipped, then resumed once that tab is gone.

`test/examples.test.ts` (`pnpm test:examples`): the app built with fsm.process's example
processes (statewalker-root#769), on each runtime of `test/runtimes.ts`; each example is started
from the library and answered request by request in the Requests panel from its scripted answers
(`test/example-forms.ts`, shared with the debugger's), until the run ends. Every engine plays agent
states with the processes' scripted stand-ins (`scriptedAdapter`; through the Worker Loader on
workerd): no agent CLI runs. CI runs them on every runtime, each within the test time budget.

The sample processes' code imports only `import type` from the engine, as process code must.
