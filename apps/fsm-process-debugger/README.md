# FSM process debugger (private app)

Developers debug runs in a browser
([statewalker-root#668](https://github.com/statewalker/statewalker-root/issues/668)): one debugger
of panels, each projecting one engine object through a catalog component of
`@statewalker/fsm.process.view-shadcn` (the timeline as a flame chart, the run tree, the state chart
with tokens, the history list, and the data, watches, breakpoints, held events and query console
panels). Not published.

- **Its engine runs on any runtime**, found and reached as the explorer's is (`locateEngine`,
  `connectEngine`): the explorer's surfaces list the targets, `debugger(target)` opens a debugger.
- **In the browser setup the engine runs in a page Worker** (`src/engine.worker.ts`), as the explorer's does: OPFS run
  store, page-lifetime clock, one Web Lock per run, the sample library (`processes/`) published at
  start, runs left running resumed. It serves the explorer's surfaces (the page lists their runs
  and processes as targets) and the debugger's (`serveDebugger`, one connection per target).
- **The page** (`src/main.tsx`) picks a target (a run, or a process definition) and shows its
  panels in F's layout (statewalker-root#618): the timeline on top; the run tree and state chart,
  or the event log, below left; data, watches, breakpoints, held events and the console below
  right. "A panel per tab" places each panel in a tab of its own, over its own connection to the
  one Debug session, as a workbench's tabs or docks would; every panel follows the picked state.
- **Requests**: a live run's open requests show in the F layout's right column, answerable as in
  the explorer (view-shadcn's `RunRequests` over the connection's `views(run)`).
- **Start a definition** with an input per parameter of its schema (a required one must be
  given).
- **Commands**: at the live edge they drive Run control; behind it, and in a finished run
  (read-only), they move the cursor. Restart from here opens the alternative run it creates; Cancel and
  Terminate end a live run. A definition opens without a run and starts paused or not.
- **Reused, not copied**, from `apps/fsm-process-explorer`: the library file's codec
  (`src/library-file.ts`, its one owner), the buffered Worker source, the library's build script
  and the static server. The Worker's engine host set-up (OPFS, history, Web Lock leases, the
  engine API's start and resume, resuming the runs left running) is the explorer's too, one module
  in the engine: `createBrowserEngineHost` (statewalker/statewalker-fsm#172). The address's hash (`#run=…` or `#process=…`, `&layout=tabs`)
  is read and written only by `src/targets.ts`.

Samples: `Hello` (a question, answered in the debugger as in the explorer), `Steps` (nested
states, each moving on at once), `Trio` (spawns 3 `Item`s: sub-processes
in the run tree), `Crowd` (spawns 24 `Item`s: its items grouped per spawning state, and a grouped
timeline), `Batch` (spawns 120 `Item`s: the run tree at scale, a page of a group at a time;
its test runs only with `pnpm test:e2e:full`) and `Notes` (writes `notes.md` twice: the History
list's download at an entry gives the file as it was then).

## Run it

```sh
pnpm dev            # builds into dist/ and serves it on http://localhost:5174
pnpm build          # minified build into dist/
pnpm test:e2e       # builds into a temporary folder and drives it in Chromium (Playwright)
pnpm test:e2e:full  # also the tests over a CI test's time budget: the 120-item run tree on
                    # every runtime, a restart of the browser's engine
pnpm test:examples  # fsm.process's example processes, each run to its end, on every runtime
```

As for the explorer, fsm-viewer's workspace dependencies come from their `dist`
(`pnpm --filter "@statewalker/fsm-viewer..." run build`), and the end-to-end tests need
Playwright's Chromium. CI runs them in `.github/workflows/debugger-e2e.yml`.

## Tests

`test/e2e.test.ts`, on each runtime of the explorer's `test/runtimes.ts` (the page's Worker, a Node
host, the workerd host of run objects, the default, and the workerd host of one engine object), each test in its own browser context: a run's request answered; a definition opened without a run and
started paused; Run control at the live edge, the cursor behind it (the event log, step, back),
live again, to the end; a breakpoint, a watch and the console; Restart from here opening the
alternative run; a run cancelled and another terminated; a finished run read-only after a
reload; a run's many sub-processes grouped in the run tree and the timeline (`Crowd`, 24 items);
the run tree at scale (`Batch`, 120 items, a page of 100 members and the next page; only with
`pnpm test:e2e:full`); each panel in a tab of its own following the picked state; an instance's
files downloaded as they were at a history entry (`Notes`, the Blob download: headless
Chromium's save picker cancels at once).

`test/examples.test.ts` (`pnpm test:examples`): fsm.process's example processes
(statewalker-root#769) on every runtime, each opened as a definition, started with its parameters
(the toolbar has an input per parameter of the definition's schema) and answered in the Requests
panel from its scripted answers until the run ends (the explorer's `test/example-forms.ts`). CI runs
them on every runtime, each within the test time budget.
