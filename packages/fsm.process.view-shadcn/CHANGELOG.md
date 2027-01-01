# @statewalker/fsm.process.view-shadcn

## 0.1.0

### Minor Changes

- a6dd7d8: The explorer and the debugger reach an engine on a host, not only in the page's Worker (statewalker/statewalker-root#768).
  - **New channels** on a connection (`adapters/wire/channels.ts`): `explorer`, `debugger:run:<run>` and `debugger:process:<name>`, beside `a2ui:<run>` and `api`. `serveConnection` takes `explorer`, `debugger` and `files` (a run's file transfers on its `a2ui:<run>` channel) and refuses a channel it is not given; the run object refuses the explorer and debugger channels. Bytes in envelopes travel as `{"$bytes": base64}`.
  - **One connection contract**, `EngineConnection` (`explorer()`, `views(run)`, `debugger(target)`, `close()`), with `workerConnection(worker)` and `webSocketConnection(url)`. `locateEngine(page)` reads where the engine is: `?engine=`, else the `engine.json` a host serves beside the page (`encodeEngineFile`, `readEngineFile`), else the page's Worker. `connectEngine(location, makeWorker)` connects.
  - **The Node engine server**, `serveEngine({ host, app, port, webSockets })` in the node entry: an app's files, the engine file, and the engine's channels on `/connect` (the WebSocket server is the caller's).
  - **view-shadcn**: `connectionHost(connection)`, the explorer's host over a connection.
- e33353f: The debugger's panels draw with shadcn/ui and lucide icons: the toolbar's commands, the Start
  form on Field, the run tree, history, data, watches, breakpoints, held events and console, the
  flame chart in the theme's tokens. A panel's surface draws flat (no card in a card); requests show
  "Nothing asked." when there are none; a busy button shows its spinner after 150 ms. The state
  charts take their colours from the shadcn tokens, so they follow light and dark (and a host's own
  tokens). `@statewalker/fsm.process.view-shadcn/ui` exports the shadcn components the apps use.
  The debugger is built from the same components as the catalog renderer and the explorer: the
  shared Button, Input, NativeSelect, Checkbox, Tabs and so on, with `data-slot` on each, and the
  components the catalog lacks added once in `src/ui` and shared: Toolbar, Tree, ChartFrame and the
  kit's resizable split panes.
- 15f3ff6: The debugger's first open of a run with many instances reads a page of snapshots, not every one
  (statewalker/statewalker-fsm#279, the human's decision on #247 (b)). A Debug session's view
  (`DebugSessionView.instances`) gives the instances in focus a page at a time (`SESSION_INSTANCES`,
  100, in instance order, the picked one too) with `total`, and its watches are evaluated over them;
  `createEngineApi` takes `sessionInstances`. The run tree, the timeline's groups and the chart's
  instances (now the root, the picked one and those with an active path) come from an instance
  index (`instanceIndex`): an ended run's from its ended-instances summary, whose lines now name each
  instance's process, definition and parent. `history.restoreInstances` restores chosen instances at
  the run's end, and `history.endedSummary` reads the summary. The watches
  panel's model gains `page: { shown, total }`, and the panel says when its watches cover a page of
  the instances in focus. A run stopped between commits keeps its whole restore for its latest view.
- 258b9c8: The debugger's History list downloads an instance's files as they were at an entry (statewalker/statewalker-fsm#360). Where the host opens archives (`DebuggerHost.openArchive`, the same as `ExplorerHost.openArchive`), each entry has a "Files" button. It streams the engine's archive of `run:<instance>?at=<stamp>` and saves it with `saveStream`.
- 5bee944: The example processes run in the explorer and the debugger on every runtime (statewalker/statewalker-root#768).
  - **Scripted stand-ins through isolating loaders**: the Worker Loader's, worker threads' and Web Workers' loaded modules expose `scripted` (they were empty): the stand-in runs in the loaded worker (the shim's `standIn`), reaching its call's tools and files in the engine, its events coming back when it ends. Agent states play their stand-ins on workerd.
  - **`EngineObject`** takes `agents`, as the browser and Node hosts do.
  - **The debugger's Start of a definition** takes its parameters: the toolbar model of a definition carries `parameters` (its schema); view-shadcn's toolbar shows an input per parameter, Start once the required ones are given.
- bbc149c: The explorer's panels draw with shadcn/ui: the library as a list with version badges, the runs
  in a Table with status Badges, a run's instances as Cards, its Process and Graph views as Tabs,
  and empty states as Empty. Below 768 px the explorer shows one surface at a time (Library, Runs,
  Run), switched by a ToggleGroup; opening or starting a run shows it.
- 0474e94: A folder of a run downloads as one archive (statewalker-root#649): `history.openArchive(run, uri, { actor, format })` opens an instance whole (`run:<instance>`), a folder of its data or inputs (`run:<instance>/data/…`), or the shared data (`run:shared/…`) as zip or tar.gz, written on the fly by webrun-vcs's `git archive` writers and streamed, never held whole; `?at=<stamp>` gives the folder as it was at a history entry, LFS files read through their objects. It needs `run.read`. Transfer streams carry it (`fileTransfersClient(port).openArchive(uri, { format })`), every engine host serves it, and the explorer's run view has a download per instance (`ExplorerHost.openArchive`).
- 099a3a2: First release of the FSM process engine (`@statewalker/fsm.process` 0.1.0, spec statewalker/statewalker-root#650) and its React views (`@statewalker/fsm.process.view-shadcn` 0.1.0), gated by the integration job (statewalker/statewalker-root#669).
- 74f4dd4: The explorer's `runs` surface is paged (statewalker/statewalker-fsm#231, the human's decision):
  `runs` holds the newest runs, a page of `RUNS_PAGE` (100) at first, and `page: { total, next? }`;
  the action `more { cursor: next }` adds the next page (rows added stay while newer runs come in
  on top). `createExplorer` takes `runsPage`. `RunList` shows "N of total runs" and More; the
  debugger app's target picker offers "More runs…" and keeps a run named in the URL selectable.
- cc1b547: Ending and restarting runs from the explorer and the debugger (statewalker/statewalker-root#768).
  - **Explorer**: the run surface has a `terminate` action beside `cancel` (`EXPLORER_ACTIONS.terminate`, input `TerminateInput`, which names the run shown). The run view shows a "Terminate the run" button.
  - **Debugger**: the toolbar has `cancel` and `terminate` actions on a live run, with "Cancel" and "Terminate" buttons.
  - **Restart from here opens the alternative.** The toolbar model's `started` now also names the run a Restart from here created, so the debugger opens it, as it opens a run a Start created.
- e33353f: The debugger's timeline:
  
  - **zooms**: zoom in, zoom out and reset buttons; Ctrl/⌘ + wheel around the pointer; a pinch on a touch screen. A drag (one finger, or the mouse) or a horizontal wheel pans; vertical swipes still scroll the page;
  - has an **axis on top**, in **real time** (round steps: ms, s, minutes) or in **events** (every two neighbouring events, a visit's start or end, the same distance apart), with faint grid lines;
  - **fits its labels**: each is shortened to its bar, a tiny bar's label may run past its end, and where two labels of a row would still overlap the earlier one stays (zooming in shows the rest; the tooltip keeps the full name);
  - draws its bars in **soft tints** of the theme instead of solid fills: a running visit a light `primary` tint with a hairline edge, a finished one `muted`, the picked one the focus ring, the cursor a thin translucent line; it stays readable without leading the page, in light and dark themes.
- 8bf7fb8: The explorer's "Download files" writes the archive to the file the person picks as it streams in, where the browser has the File System Access API (`showSaveFilePicker`): the page no longer gathers a large instance's whole archive in memory (statewalker/statewalker-fsm#359). Elsewhere, or where the picker is refused (a cross-origin frame), it downloads a Blob as before. `saveStream(suggestedName, open)` does this for any streamed file, and `archiveFileName` names a folder's archive as the engine does.
- 45f9667: The views draw with shadcn/ui on Tailwind CSS v4, as the platform's renderer does: the basic
  catalog components (Text, Column, Row, Card, Button, TextField, ChoicePicker, CheckBox), a
  surface's refusal, transfers and file preview use `@statewalker/ui.view.shadcn` and the shadcn
  components the kit lacks, added with the shadcn CLI (Field, Checkbox, RadioGroup, Alert, Empty,
  Spinner, NativeSelect, Table, Badge, ToggleGroup), instead of `sw-*` classes.
  A host compiles Tailwind v4 over `@statewalker/fsm.process.view-shadcn/styles.css` and brings theme
  tokens: `@statewalker/fsm.process.view-shadcn/theme.css` (light, and dark as the `.dark` class) or its
  own. `ThemeSelect`, `useTheme`, `applyTheme` and `readTheme` set `.dark` from a remembered pick
  or the system's colour scheme. `react-dom` is now a peer dependency.
- c478b58: The view objects and their React renderer are statewalker/webrun-views' packages: `@statewalker/fsm.process` depends on `@statewalker/webrun-views` (`ClientStub`, `ViewHub`, `serve`, schema forms, ...) and `@statewalker/fsm.process.view-shadcn` on `@statewalker/webrun-views-react` (`ViewsSurfaces`, `SurfaceMirror`, `createRegistry`, ...), which draws with shadcn/ui. Neither package has a `./views` entry any more, and the main entries do not re-export them.

### Patch Changes

- 6e444cc: The timeline's axis leaves out a tick label that would print over the one before it (near the right edge, where a label ends at its tick).
- f6564dc: On `@statewalker/webrun-views` ^0.3.0 and `@statewalker/webrun-views-react` ^0.4.0: a surface's Card pads its content once, so the request cards lose the empty band above and below them.
- Updated dependencies [63978a1]
- Updated dependencies [fb951d9]
- Updated dependencies [713517c]
- Updated dependencies [dadbaf7]
- Updated dependencies [7ea0d6e]
- Updated dependencies [e66b5ee]
- Updated dependencies [4d43af3]
- Updated dependencies [abe16fd]
- Updated dependencies [bc0856b]
- Updated dependencies [a6dd7d8]
- Updated dependencies [eb6f06e]
- Updated dependencies [0747ac4]
- Updated dependencies [125d80a]
- Updated dependencies [65eaa32]
- Updated dependencies
- Updated dependencies [95091d1]
- Updated dependencies [d7fd3c0]
- Updated dependencies [359d3dd]
- Updated dependencies [bcadc87]
- Updated dependencies [efdb08d]
- Updated dependencies [20a95c6]
- Updated dependencies [3549ad4]
- Updated dependencies [6c3e74a]
- Updated dependencies [4b9645c]
- Updated dependencies [b66e44c]
- Updated dependencies [15f3ff6]
- Updated dependencies [2be8023]
- Updated dependencies [ee2e6dd]
- Updated dependencies [390150a]
- Updated dependencies [ea60871]
- Updated dependencies [bb6601c]
- Updated dependencies [4dfacdb]
- Updated dependencies [887b559]
- Updated dependencies [c501b94]
- Updated dependencies [7b03872]
- Updated dependencies [cc321aa]
- Updated dependencies [6e9ca21]
- Updated dependencies [ff6124b]
- Updated dependencies [8aa2610]
- Updated dependencies [05fdea6]
- Updated dependencies [2d643f3]
- Updated dependencies [65cbc6f]
- Updated dependencies [5bee944]
- Updated dependencies [046a199]
- Updated dependencies [35e1a50]
- Updated dependencies [ff37901]
- Updated dependencies [195f51d]
- Updated dependencies [7cfb8d7]
- Updated dependencies [648ffaa]
- Updated dependencies [576b6cb]
- Updated dependencies [0474e94]
- Updated dependencies [d1cb6a4]
- Updated dependencies [099a3a2]
- Updated dependencies [6bd00d5]
- Updated dependencies [ba64e4a]
- Updated dependencies [82927dc]
- Updated dependencies [b70212b]
- Updated dependencies [c717a60]
- Updated dependencies [de632c3]
- Updated dependencies [6e444cc]
- Updated dependencies [4c307f6]
- Updated dependencies [1942770]
- Updated dependencies [c862a5b]
- Updated dependencies [959a1e8]
- Updated dependencies [cac4306]
- Updated dependencies [f609c8f]
- Updated dependencies [95dfd63]
- Updated dependencies [4d0058e]
- Updated dependencies [a9dff49]
- Updated dependencies [77279da]
- Updated dependencies [5011cbf]
- Updated dependencies [2c019af]
- Updated dependencies [59bb8c3]
- Updated dependencies [19508be]
- Updated dependencies [db8df4c]
- Updated dependencies [1ed9941]
- Updated dependencies [6e942fe]
- Updated dependencies [7b1dbc7]
- Updated dependencies [0061b4e]
- Updated dependencies [40ae123]
- Updated dependencies [38200c7]
- Updated dependencies [9ba10ba]
- Updated dependencies [2d0e1c9]
- Updated dependencies [54a9b01]
- Updated dependencies [0f7549c]
- Updated dependencies [7e6770d]
- Updated dependencies [40ed0d2]
- Updated dependencies [74f4dd4]
- Updated dependencies [bb0d1a2]
- Updated dependencies [15506fe]
- Updated dependencies [1c96878]
- Updated dependencies [8b4445e]
- Updated dependencies [530d001]
- Updated dependencies [dddb66e]
- Updated dependencies [c45ccf5]
- Updated dependencies [ce57efa]
- Updated dependencies [9e1d7fc]
- Updated dependencies [cfbb515]
- Updated dependencies [bd872a9]
- Updated dependencies [9e14c66]
- Updated dependencies [09e2b2f]
- Updated dependencies [bb67370]
- Updated dependencies [3c863f0]
- Updated dependencies [ef519c2]
- Updated dependencies [cc1b547]
- Updated dependencies [b4dc9e5]
- Updated dependencies [06b098e]
- Updated dependencies [c8a542d]
- Updated dependencies [4de5237]
- Updated dependencies [90f8002]
- Updated dependencies [530d001]
- Updated dependencies [bf3daee]
- Updated dependencies [4f59b33]
- Updated dependencies [9f4d9a1]
- Updated dependencies [b491cfd]
- Updated dependencies [17b290d]
- Updated dependencies [485acf1]
- Updated dependencies [fe809ae]
- Updated dependencies [c2687ad]
- Updated dependencies [1c920e0]
- Updated dependencies [c867101]
- Updated dependencies [af25da6]
- Updated dependencies [6eae285]
- Updated dependencies [eb576ec]
- Updated dependencies [6f07d86]
- Updated dependencies [ca2d203]
- Updated dependencies [06e4242]
- Updated dependencies [bdc1c71]
- Updated dependencies [506c6fb]
- Updated dependencies [cad2bd8]
- Updated dependencies [95aa786]
- Updated dependencies [cc9b688]
- Updated dependencies [7c0fc70]
- Updated dependencies [6b47593]
- Updated dependencies [c444407]
- Updated dependencies [e33353f]
- Updated dependencies [c478b58]
- Updated dependencies [7d2c619]
- Updated dependencies [4d43af3]
- Updated dependencies [f6564dc]
- Updated dependencies [cc93392]
- Updated dependencies [bac7cf2]
- Updated dependencies [8b020b3]
- Updated dependencies [7119b32]
- Updated dependencies [e2cc7c4]
  - @statewalker/fsm.process@0.1.0
  - @statewalker/fsm-viewer@0.7.0
  - @statewalker/fsm-charts@0.3.0
