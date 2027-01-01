# @statewalker/fsm.process

## 0.1.0

### Minor Changes

- 63978a1: An agent call's mid-call `ask` survives a reload (statewalker/statewalker-fsm#152).
  - **How it works.** For an adapter that declares `resumes: true` (the scripted adapter does), an ask whose form is open ends the call's turn. The turn's job outcome keeps its slice of the call's transcript, which `core/agent-transcript.ts` owns and versions. The visit waits on the form, a wait a reload restores. The next turn, the job `agent.<State>.<visit>.t<n>`, is a fresh call given `call.transcript`: the earlier turns, with the ask's answer as its tool result.
  - **Across turns.** The call's files, usage, progress and ask numbering carry over. Writes to files that are not outputs are undone at the call's end.
  - **Adapters that do not resume** keep their ask inside the call, as before.
- a6dd7d8: The explorer and the debugger reach an engine on a host, not only in the page's Worker (statewalker/statewalker-root#768).
  - **New channels** on a connection (`adapters/wire/channels.ts`): `explorer`, `debugger:run:<run>` and `debugger:process:<name>`, beside `a2ui:<run>` and `api`. `serveConnection` takes `explorer`, `debugger` and `files` (a run's file transfers on its `a2ui:<run>` channel) and refuses a channel it is not given; the run object refuses the explorer and debugger channels. Bytes in envelopes travel as `{"$bytes": base64}`.
  - **One connection contract**, `EngineConnection` (`explorer()`, `views(run)`, `debugger(target)`, `close()`), with `workerConnection(worker)` and `webSocketConnection(url)`. `locateEngine(page)` reads where the engine is: `?engine=`, else the `engine.json` a host serves beside the page (`encodeEngineFile`, `readEngineFile`), else the page's Worker. `connectEngine(location, makeWorker)` connects.
  - **The Node engine server**, `serveEngine({ host, app, port, webSockets })` in the node entry: an app's files, the engine file, and the engine's channels on `/connect` (the WebSocket server is the caller's).
  - **view-shadcn**: `connectionHost(connection)`, the explorer's host over a connection.
- eb6f06e: The explorer and the debugger over one Durable Object per run (statewalker/statewalker-root#770). `engine.json` may name where a run's own WebSocket is (`runs`, a path with `{run}`), and the WebSocket connection then opens one per run for its views and its debugger. A `RunObject` serves its run's debugger (`debugger:run:<run>`, read-only once the run ended) and its views with their file transfers, takes `agents` and `debugger` options, and with `federation` its debugger works over the engine API spanning the run objects (Start and Restart from here in objects of their own). The `RunDirectory` publishes the host's `bundles` at start and serves a definition's debugger (`debugger:process:<name>`). The apps' end-to-end suites run on `workerd-runs`, the apps' workerd host of run objects.
- 0747ac4: An alternative is archived (#458). Its bundle holds its branch alone, as `main`, with the history it shares with its original, so it reloads on its own as a repository of its own. The LFS objects of the shared repository go beside the bundle. Once the bundle is stored, the alternative's link and branch leave the original's repository. An original is refused only while an alternative linked to its repository is in the run store. `RunVcs.unlink` (optional) unlinks a linked worktree, and `RunVcs.bundle` of a linked worktree writes its branch alone. On the Durable Object hosts, a run object removes the copy of an original kept beside its own run once that run is archived. Restart from here of an archived original works across run objects: the original's object serves its archived bundle as the copy, and the original stays archived (`RunBundler.archive`). In one engine it is refused with `ArchivedRunError`: reload the original first.
- 65eaa32: An original waits for its incomplete alternatives (statewalker-fsm#493). A run object keeps the
  record of the alternatives restarted from its run into other objects that still read its history
  (`/object/dependents/<alt>.json`, one file each, read and written only by
  `durable-object/dependents-record.ts`). The alternative's object calls `begin` and `complete` on
  its original through `dependentsClient` (`PUT`/`DELETE …/<run>/dependents/<alt>`), or
  `withDependent`, which clears the entry when the restart fails. While the record is not empty, the
  run's archive is refused with `IncompleteAlternativesError` naming them, and a begin during an
  archive is refused with `BeginRefusedError`; a begin from an archived original answers `archived`.
  The history takes the guard as its new `dependents` option (`DependentsGuard`).
- 359d3dd: Triggers can read `children:<state>`, the children of the instance's latest visit of a state counted by status: `{ total, waiting, running, completed, failed, cancelled, terminated }` (statewalker/statewalker-fsm#280). The engine updates it on each child's change, so a join reads one value per evaluation however many children there are: `observe({ watch: ["children:Spread", "var:width"] }, (d) => d.get("children:Spread").completed === d.get("var:width") ? "joined" : undefined)`. A join over `child:*` still works, but it is handed every child on each evaluation. The scale scenarios join through the summary, and the CI sweeps check that the inputs triggers are handed grow linearly in every dimension.
- efdb08d: Run commits a chart asks for (statewalker-fsm#381): a declared file with `"commit": "on-write"` makes the next step of its instance a run commit whenever the file changed, so each of its versions gets its own commit; a state with `"commit": "on-exit"` makes the step that leaves it a run commit. The requests of one step make one commit; a chart that declares neither commits as before. New build rule R1 checks the values; the step and `instance.ended` events carry `commit: true` when asked (not logged).
- 3549ad4: An alternative restarted shallowly completes its copy of the original in the background, in paced alarm slices (statewalker-fsm#492). Each alarm recomputes what is absent and makes one fetch, of at most a slice (`COPY_SLICE`: about 8 MiB, or 64 commits deepened): the commits below the shallow boundary, the sizes of absent blobs (git v2 `object-info`, now advertised by the git route), some blobs, or some LFS objects (`…/<run>/lfs`, and `…/<run>/bundle` with `"working": false`). The next alarm comes at once while there is more, and after `retryMs` when the original is unreachable; the copy keeps its promisor remote until nothing is absent. Then its shallow state and promisor remote go. An alternative whose copy is incomplete refuses its archive. The alarm clock gains `wakeAt`, and `RunObjectOptions` gains `copySlice`.
- b66e44c: The debugger's projection as plain functions over an actor's engine API (`readDebugger`,
  `readTimeline`, `debuggerAction`, `applyDebuggerEffect`), and `bindActor`, so a host with its own
  view objects serves the debugger's panels without copying `createDebuggerViews`.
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
- bb6601c: The Durable Object hosts take an archive store (#451): `RunObjectOptions.archive` and `EngineObjectOptions.archive` give the object's history the store its `archive` and `reload` use. The store is one of two kinds. `objectArchive()` is a folder of the object's own SQLite store, so a local workerd archives with no cloud account. `r2ArchiveStore(bucket)` is an R2 bucket binding: a write of more than one part streams through a multipart upload, holding one part (8 MiB by default) in memory. `folderArchiveStore(files, folder)` makes a store of any files' folder. The apps' workerd hosts give their objects an archive store: their `ARCHIVE` R2 bucket when it is bound, and otherwise each object's own storage. Nothing archives a run by itself: a run is archived when its history's `archive` is called.
- 4dfacdb: A memory profile for the Durable Object hosts (statewalker-fsm#412). `DURABLE_OBJECT_MEMORY_PROFILE` is the profile `RunObject`, `RunDirectory` and `EngineObject` now use unless their options give another (`memory`):
  
  - the SQL run store reads at most 1 MiB of content per query (`wholeReadLimit`; a longer read now also pages within it);
  - the restore checkpoints are bounded to an estimated 16 MiB (`HistoryOptions.restoreCheckpointBytes`, the least recently used commits dropped first);
  - the git layer writes bundles with a 16 MiB delta window and an 8 MiB delta cache, does not delta-search blobs over 1 MiB, and imports a bundle's pack with a 16 MiB base cache (`VcsOptions.memory`).
  
  Other hosts keep their defaults.
- 7b03872: The engine API archives and reloads runs (#451): `archive(actor, run)` sends an ended run to the host's archive store, and `reload(actor, run)` brings it back. Both are allowed by the new policy act `run.archive`. `RunInfo.archived` says where an archived run's bundle is. The run directory's API spanning objects forwards both to the run's object. A run object takes its run back on a reload, also when it was created again while the run was archived. `EngineApiOptions.archiveChanged` tells a host of each archive and reload. A reload that cannot happen throws `ReloadRefusedError`: the run is not archived, or its folder is in the run store. A history without an archive store throws `NoArchiveStoreError` for both calls. Over the run objects' wire, `ArchivedRunError`, `ArchiveRefusedError`, `ReloadRefusedError` and `NoArchiveStoreError` answer 409. An alternative is not archived: its folder is a branch of its original's repository.
- ff6124b: `EngineObject` in the durable-object entry: one Durable Object hosting a whole engine, every run of a tenant, serving the explorer, the debugger, each run's views (with file transfers) and the engine API over hibernating WebSockets (statewalker/statewalker-root#768). It is what the apps connect to on workerd. `hostEngine` (debug) is the set-up every single-engine host shares (the engine API with leased starts and resumes, the library published, the runs left running resumed); the browser host now uses it.
- 2d643f3: A long run spreads over a Durable Object's events (statewalker/statewalker-fsm#226):
  - `EngineObject` and `RunObject` carry one slice of a run per event (`EVENT_SLICE`: 1,000 commits or 10 s, whichever first; the objects' `slice` option). Once a slice is spent, the run waits, the object asks for its alarm now, and the alarm's event begins the next slice. An object loaded again in between resumes the run from its storage.
  - New in the core: `Pacer`, which an engine takes as its `pacer` option, and before which every run's gate commits.
  - New in the alarm clock: `wakeSoon()`, which shares the object's one alarm with the engine's timers.
  
  A run of 104,770 history entries on workerd now takes 8 events of at most 9.6 s of CPU each, within the 30 s per event.
- 65cbc6f: Example processes that run on their own and talk to the user through forms
  (statewalker-root#769).
  - **`fsm-process run`** gains `--answers <file>`, which answers open requests from a scripted
    answer file (`{ "answers": [{ request, value } | { request, decline }] }`, owned by
    `hitl/answer-script.ts`: `decodeAnswerScript`, `encodeAnswerScript`, `answerScriptPlayer`). It
    gains `--forms`, which asks each open request field by field in the terminal. And `start`,
    `answer` and `run` gain `--agent claude|codex|scripted|<command template>`; the default is the
    processes' scripted stand-ins.
  - **Agents on the hosts:** `createNodeHost` and `createBrowserEngineHost` take
    `agents: (loader) => AgentStates`.
  - **A hosted run's `answer`** waits for the request surface's version before it writes, so a fast
    answer is no longer refused `stale`.
  - **`examples/processes`** holds six examples (deterministic, with sub-processes, and with agent
    states run through a CLI agent), each with a README and scripted answers. `pnpm example <Name>`
    runs any of them from a terminal.
- 5bee944: The example processes run in the explorer and the debugger on every runtime (statewalker/statewalker-root#768).
  - **Scripted stand-ins through isolating loaders**: the Worker Loader's, worker threads' and Web Workers' loaded modules expose `scripted` (they were empty): the stand-in runs in the loaded worker (the shim's `standIn`), reaching its call's tools and files in the engine, its events coming back when it ends. Agent states play their stand-ins on workerd.
  - **`EngineObject`** takes `agents`, as the browser and Node hosts do.
  - **The debugger's Start of a definition** takes its parameters: the toolbar model of a definition carries `parameters` (its schema); view-shadcn's toolbar shows an input per parameter, Start once the required ones are given.
- 046a199: The explorer's projection is exported as plain functions over an actor's engine API (statewalker/statewalker-root#784):
  - `readLibrary`, `readRuns` (with `floorAfter` for `more`), `readRun` and `openRequests`: what each surface holds;
  - `startForm` and `parametersFrom`: the Start form's drafts and the typed parameters read from them;
  - `endRun`: cancel and terminate;
  - `cursorOf`, `newestFirst` and `runInstanceOf`.
  
  A host with view objects of its own (the platform's FSM fragment) calls these functions instead of copying the explorer. `createExplorer` uses them and behaves as before.
- 35e1a50: `resumeRunning(api, actor)`: at a host's start, opens through the engine API every run the index
  shows running that the engine does not advance yet, skipping runs another host holds.
  `RunLockedError` moves to the main entry (the Node entry still exports it). The explorer app
  resumes the runs a reload left running (statewalker/statewalker-fsm#124).
- 648ffaa: The engine API spanning objects (statewalker/statewalker-root#770): `federatedEngineApi` (debug) answers the engine API over a run directory and one object per run. The directory answers what spans runs (`publish`, `processes`, a published process's `definition`, `runs`, where a running run is live); every call about one run goes to the engine API of the object holding it; `start` names the new run before its object starts it; a Debug session's id is `<run>:<session>` (`federatedSession`, `sessionOf`); Restart from here goes to the host's `restart`. The conformance suite runs the engine-API scenarios over a federation in one process (`ScenarioHost.federated`). `mountedRunStore` moves to core (the durable-object entry still exports it).
- 0474e94: A folder of a run downloads as one archive (statewalker-root#649): `history.openArchive(run, uri, { actor, format })` opens an instance whole (`run:<instance>`), a folder of its data or inputs (`run:<instance>/data/…`), or the shared data (`run:shared/…`) as zip or tar.gz, written on the fly by webrun-vcs's `git archive` writers and streamed, never held whole; `?at=<stamp>` gives the folder as it was at a history entry, LFS files read through their objects. It needs `run.read`. Transfer streams carry it (`fileTransfersClient(port).openArchive(uri, { format })`), every engine host serves it, and the explorer's run view has a download per instance (`ExplorerHost.openArchive`).
- d1cb6a4: `ctx.form(id, { to })` addresses a form to one actor, such as the person who answered an earlier form (statewalker/statewalker-fsm#433).
  - **Stored.** The envelope's addressee gets `actors: [{ kind, id }]`. Snapshots and history entries without it read as before.
  - **Who may answer.** Only that actor, and only while it still passes the ask's `kinds` and `roles`. `to` narrows the addressee and never widens it.
  - **When the actor has left the role,** nobody can answer. The form waits for its deadline or its withdrawal, and the run's log says so when the form opens.
  - **Bad values fail the visit** (check `ask`): a `to` that is not an actor, such as a `"deadline"` answeredBy, or one of a kind the ask does not take. A chart cannot declare `actors` (rule H1).
- 099a3a2: First release of the FSM process engine (`@statewalker/fsm.process` 0.1.0, spec statewalker/statewalker-root#650) and its React views (`@statewalker/fsm.process.view-shadcn` 0.1.0), gated by the integration job (statewalker/statewalker-root#669).
- 6bd00d5: Cloudflare Workflows' API on the FSM engine's own records (statewalker/statewalker-root#884).
  - **`ctx.step` in state handlers.** `do`, `sleep`, `sleepUntil` and `waitForEvent`, with workerd's step config, retries, backoff, timeouts, errors and replay. Records live in the instance's step journal (`instances/<instance>/steps.json`); waits run on the engine's clock, and a handler that only waits rests.
  - **`fsmWorkflow(engine, { process, actor })`.** A Workflow binding over the engine's runs: `create`, `get`, `status`, `pause`, `resume`, `terminate`, `restart` and `sendEvent`. `sendEvent` answers an open input request by its id.
  - **`RunHandle.sendEvent`.** Sends an event to the step API's waits.
  - **The `workflows` module.** The API's types and rules, and the step runtime `createWorkflowStep`.
- 6e444cc: `createNodeHost` gives its `agents` factory a second argument, `{ recorded }`: an adapter that
  replays the recorded calls of the run an alternative branched from. Registered as `recorded`
  (the CLI's agents do), Restart from here works for runs with agent states on a Node host; before,
  the alternative was refused because no `recorded` adapter was registered (#356).
- c862a5b: One rule for a path in an instance's files (`instancePathProblem`, `notAnInstancePath`,
  statewalker/statewalker-fsm#305): relative to the instance's folder, with no leading `/`, no `\`
  and no empty, `.` or `..` segment. `ctx.files`, a file display block and the engine API's
  `readFile` refuse any other with an error naming the path, what is wrong (`starts with "/": write
  "draft.md"`) and the rule (P5). The build's rule P5 now also flags the literal paths of
  `ctx.files.read|write|exists|remove|removeFolder` calls and of `kind: "file"` display blocks in
  handlers, exits, cleanups and `lib/`. `ctx.files` now refuses empty and `.` segments (`a//b`,
  `./a`), which display blocks already refused.
- 95dfd63: A handler run in another isolate (the isolated pool, the Worker Loader) whose rest in its steps
  outlasts its wall budget now ends its call, and runs again from its step journal once the wait wakes
  (statewalker-fsm#482). Work the code ran beside a step wait it did not await no longer escapes the
  wall budget or the pool's size. A rest no longer stops the wall budget. A rest that ends within the
  budget keeps its call and worker. The rule is in `core/call-rests.ts` (`callWall`,
  `CallSuspendedError`).
- 5011cbf: Lazy reads of an alternative's absent history (statewalker-fsm#494): a restore below the branch point fetches the commit's run record, snapshots and what its caller will read in one batch (`RestoreOptions.also`, `RunRepositoryReader.prefetch`; `readFile` passes its file), instead of one round trip per file. An unreachable original raises `OriginalUnreachableError` (a `PromisorFetchError` naming the original's git route); the walk reports it once vcs-core passes such errors through commit loads (statewalker/webrun-vcs#972).
- 19508be: Run bundles carry their LFS objects beside the pack, streamed, never as git blobs (statewalker/statewalker-fsm#411). `RunVcs.bundle` resolves to `{ bundle, lfs }`, where `lfs` yields `{ oid, size, content }` read from the LFS store. `unbundle(files, dir, bundle, lfs)` puts each object into the LFS store as it comes, hashed on the way. Bundling no longer adds blobs to the run repository.
  
  The archive stores the objects one file each in `archiveLfsFolder(run)`, recorded in the index entry as `archived.lfs`, so the archive file stays a plain git bundle. A run copy carries them as `{"lfs": <oid>}` records between the bundle and the working files.
  
  Bundles and archives written before this change carry their LFS objects as `refs/lfs/<oid>` blobs and still load. The scale test archives, reloads and copies 48 MiB of LFS files within 24 MiB.
- 7b1dbc7: A process lowers the step budget of its own calls in `process.json`: `limits.stepWallMs` and `limits.stepCpuMs` (statewalker-fsm#190), whole numbers of milliseconds. The lower of the host's (`budget`) and the process's applies; a manifest never raises it, and a resource the host's loader does not enforce stays unenforced. A manifest's limits are read through one reader (`manifestLimits`); validate reports a value that is not a positive integer (F1).
- 0061b4e: Migrating runs to a changed process (statewalker/statewalker-root#663): migration steps in a
  process folder (`migrations/<from>-<to>.json`, with an optional pure `migrate` in
  `<from>-<to>.ts`, build rule M1), the engine API's `dryRunMigration` and `migrate` (`run.migrate`,
  served over webrun-rpc), the ladder (steps, an approved agent-written script, the automatic remap,
  checks), one `migrate` history entry per instance with a run commit, and `Engine.release(run)`
  for a run at rest.
- 0f7549c: An output file entry's `path` may be a glob, such as `{ "path": "issues/*.md" }` or `docs/adr/**` (statewalker/statewalker-fsm#428).
  - **Syntax.** `*` matches within one folder and `?` matches one character. `**`, as a whole segment, matches any folders below. Every other character is literal. One module, `definitions/path-patterns.ts`, owns the syntax and the matching.
  - **Agent states** keep every file they write that matches, and each one is recorded as its own history `write`. A required pattern needs at least one matching file after the call.
  - **The outputs baseline** keys a pattern as `file:<pattern>`. Its value is the digest of its matching files' paths and digests, or `null` when none matches.
  - **`commit: "on-write"`** applies to every matching file.
  - **Validate (P5)** checks that a pattern stays in the run folder, and that `**` stands alone between slashes. An input path that holds `*` or `?` is now an error.
- 74f4dd4: The explorer's `runs` surface is paged (statewalker/statewalker-fsm#231, the human's decision):
  `runs` holds the newest runs, a page of `RUNS_PAGE` (100) at first, and `page: { total, next? }`;
  the action `more { cursor: next }` adds the next page (rows added stay while newer runs come in
  on top). `createExplorer` takes `runsPage`. `RunList` shows "N of total runs" and More; the
  debugger app's target picker offers "More runs…" and keeps a run named in the URL selectable.
- 15506fe: Run repository layout 2 (statewalker-fsm#243): files store no instance id their folder already
  gives (log lines, snapshots, a spawn's job record, a hashed folder's `instance.id`), so the bytes a
  run stores grow linearly with its nesting depth. A process may declare `childIdWidth` in its
  `process.json` (1–9, default 1): its children's id segments are zero-padded to that width
  (`root.0001`) and sort in creation order. Layout 1 runs are read and resumed as they are; a
  resume moves them to layout 2 before writing anything.
- 8b4445e: The replay-everything mode copies the run store between the history's commits (statewalker/statewalker-fsm#476). On a store whose calls yield, the copy was listed while a commit out of the engine's gate (a terminate's) was being written: it held the new head without the objects written after their folder was listed, and its reload failed with `UnknownLayoutError: run r1 has layout undefined`. The repository itself was whole: a commit stores its objects before it moves the branch.
  - **New:** `History.betweenCommits(run, task)` runs `task` once the run commits and working checkpoints under way are written, and before any queued meanwhile.
  - `Replay.attach` takes the engine's `history`.
- dddb66e: Restart from here across objects (statewalker/statewalker-root#770): the original's run object copies the run (`POST …/<run>/bundle`, `run.restore`: its repository as one git bundle, `RunVcs.bundle`, and its working files) and the alternative's object (`POST …/<alt>/restart`) unbundles it beside its own run and makes the alternative there (`bundleRun`, `restartFromBundle`, `restartAcross` in debug; `restartAcrossObjects` for the run directory's API). A run object holding an alternative keeps the copy of its original and advances only the alternative. The conformance suite's federation restarts the same way, and the Restart-from-here scenarios pass on it.
- c45ccf5: Restart from here across run objects: the alternative's object fetches its original's run copy from the original's object itself (`fetchRunCopy`, through `RunObjectOptions.federation`), so the alternative's history is never what a caller of `…/<alt>/restart` sends; a restart carrying a body is refused (statewalker/statewalker-fsm#387). `restartFromBundle` takes a `copyOf(actor, run)` in place of the copy, `restartAcrossObjects` sends the restart request only, and `restartAcross` is gone. Two restarts into one alternative's id at once: the second is refused before it writes.
- ce57efa: The engine API's `restartFrom` takes an optional `jobs` option, the per-kind job copy policy of the
  alternative (`recorded` copies the original's job outcomes, `live`, the default, runs a job again
  unless its outcome was recorded before the point). `JobBranchPolicy` and its validator
  `jobBranchPolicy` are its one definition, shared with the history's `AlternativeOptions.jobs`
  (statewalker/statewalker-fsm#160).
- 9e1d7fc: Restart from here across objects copies the original shallowly (statewalker-fsm#491; ADR `docs/adr/2026-12-21-restart-across-objects-shallow-fetch.md`). The alternative's object resolves the point on the original's side (`…/<run>/point`), fetches main over the git route down to the parent commit without blobs, prefetches the head's and the parent's blobs in one batch, takes the LFS objects the restart reads and the working files (`…/<run>/bundle` with `x-copy`), and checks out main's head. The copy keeps the original as its promisor remote in `.git/config` (`partial-copy.ts`): what it lacks is fetched when read, as the alternative's owner (`VcsOptions.remoteFetch`). The restart's requests between objects do not grow with the history. An absent LFS object now fails a read (`MissingLfsObjectError`) instead of reading as an empty file. An archived original is copied from its bundle, and `RunObjectOptions.restartCopy` can ask the bundle copy.
- 09e2b2f: The run directory serves the explorer over the run objects (statewalker/statewalker-root#770). A `RunObject` has the engine API of its one run (`run.api`), served on `POST …/<run>/api` (`run-calls.ts`: `serveRunCall`, `runObjectApi`, errors thrown again with their names, `watch` as NDJSON lines). Given `RunDirectoryOptions`, the `RunDirectory` serves the explorer and the engine API spanning the run objects (`federatedEngineApi`) on `…/connect` over hibernating WebSockets. There is no engine bus across objects: a run object tells the directory its run changed (`POST …/changed`), gathered over `notifyMs` and before its event ends, and the explorer re-reads at its own pace. The explorer takes a `policy` and `changed()` where it has no engine (`EXPLORER_EVENTS` lists the events that refresh it).
- 3c863f0: A `RunObject` serves its run repository over git protocol v2 at `…/<run>/git/…`, next to `…/<run>/bundle` (statewalker-fsm#490): upload-pack only (receive-pack and protocol v0 are refused), shallow fetches and the `blob:none` filter allowed, objects served by id, checked for `run.restore` as the bundle is. The run's branch is served as `main` (an alternative's too). An archived run's object refuses the route (409 `ArchivedRunError`): its run is still copied from its bundle. The route's path and protocol have one definition (`RUN_GIT`, `RUN_GIT_PROTOCOL`, `runGitUrl`, `runGitPath`), and the vcs layer gains `RunVcs.uploadPack`.
- cc1b547: Ending and restarting runs from the explorer and the debugger (statewalker/statewalker-root#768).
  - **Explorer**: the run surface has a `terminate` action beside `cancel` (`EXPLORER_ACTIONS.terminate`, input `TerminateInput`, which names the run shown). The run view shows a "Terminate the run" button.
  - **Debugger**: the toolbar has `cancel` and `terminate` actions on a live run, with "Cancel" and "Terminate" buttons.
  - **Restart from here opens the alternative.** The toolbar model's `started` now also names the run a Restart from here created, so the debugger opens it, as it opens a run a Start created.
- b4dc9e5: A run object starts its run paused (statewalker/statewalker-root#770): `POST …/<run>/start` takes `paused` (which needs `run.control` too), and starts the run through the object's engine API, as the engine API's `start` with `paused` does across objects: the debugger's Start of a definition on run objects.
- bf3daee: `SCALE_LIMITS` (core/budgets.ts): the limits the scale sweeps found per runtime and host, each dimension's largest workable size, where it fails, and the ticket of a missed target (statewalker/statewalker-root#773). workerd's first: `EngineObject` and `RunObject`.
- 9f4d9a1: The scale sweeps per runtime (statewalker/statewalker-root#773): `RUNTIME_SCALE_SWEEPS` (each runtime's sweeps, 10x past its `SCALE_TARGETS`, from `scaleSweepsTo`), `RUNTIME_LIMITS` and `RuntimeLimits` (the limits a runtime enforces in production but not where it is measured: workerd's CPU time per event and isolate memory), and `overLimits` in the conformance entry, which judges a point that completed against them. A point's arguments (`PointArgs`) name the host that runs it (`host`) and are encoded as one JSON argument. The harness's `shapeLimits` raises a group's concurrency to the shape's waiting leaves, so they all wait at once.
- 6eae285: A start checks its parameters against the process's `parameters` schema and fills in the schema's
  `default`s (statewalker/statewalker-fsm#218, #309). One function, `startParameters`, does it for
  every start: `engine.start` (and so the engine API, the CLI, the explorer, the debugger and the
  Durable Object), a spawn's step check and its child's creation, and the build's rule B2. **Behaviour
  change:** a run whose parameters do not match the schema (a required one missing, a wrong type, an
  undeclared one where `additionalProperties` is false) used to start and is now refused with a
  `ParametersError` (`process`, `problems`); a Durable Object answers it with 400. A run or a child
  started without a parameter that has a `default` now has that variable. A continuation is not
  checked: it carries its run's variables over.
- eb576ec: `ctx.step` in handlers run in another isolate: the Worker Loader on workerd and the isolated pool's
  worker threads and Web Workers (statewalker/statewalker-fsm#474).
  - The step runtime runs next to the code, generated from its own source. The engine serves it the
    visit's journal, its clock, its `step` timer's waits and the visit's abort, over the handler's
    host calls (`core/step-host.ts`).
  - An event a step takes stays in the instance's step journal until the save that records it, so
    the take and its record are written together.
  - A handler that only waits in its steps rests. Its call runs no wall budget meanwhile (its CPU is
    still counted), each stretch of work after a rest has the whole budget again, and its worker
    leaves the pool's count.
- 6f07d86: The step runtime (`ctx.step`) can be shipped to an isolate as source: `stepRuntimeSource()` defines
  `workflowStep(port)` from the runtime's own functions (`workflowStepWith`, `stepRulesWith`), and
  runs the same from an engine built with kept names or minified (statewalker/statewalker-fsm#474). A
  step port may answer `takeEvent` asynchronously, and bring its clock up to date (`sync`).
- ca2d203: Run bundles stream (statewalker/statewalker-fsm#410): `RunVcs.bundle` gives the bundle as an `AsyncIterable<Uint8Array>` (refs and objects fixed when it resolves, header and pack written as it is read) and `unbundle` takes one, its pack going into the repository as it comes. The archive writes the bundle into the archive store as it is made and checks the stored length without reading it back; reload streams the archive file into `unbundle`; a run copy (`RunCopy.bundle`) carries the bundle in frames (`{"bundle":"frames"}`; a copy in the earlier length-prefixed form still reads). A 100 MiB run repository is archived, reloaded and copied within 24 MiB (`pnpm test:scale`). LFS objects still ride in the pack (statewalker/statewalker-fsm#411).
- 06e4242: Restart from here across run objects streams the run copy (statewalker/statewalker-fsm#388): `RunCopy.working` is an async iterable of files whose bytes are read as the copy is sent (`bundleRun`) and written as they arrive (`restartFromBundle`); `encodeRunCopy` returns a `ReadableStream` and `decodeRunCopy` reads one (a new framed format: the bundle, then each file's bytes in frames). Only the git bundle is held whole, once on each side: restarting from a run with 128 MiB of files took workerd +174 MiB of resident memory instead of +973 MiB.
- 6b47593: The git layer takes webrun-vcs's `MemoryProfile` whole (statewalker-fsm#412). `VcsMemoryProfile` is webrun-vcs's `MemoryProfile` plus `deltaSearch`, and `webrunVcs({ memory })` passes it to every repository it opens (`createGitFilesBackend({ memory })`, the git route's included), to the packs it writes and to a bundle's import. A pack the git route serves is still written under vcs-transport's own limits (statewalker/webrun-vcs#976). `DURABLE_OBJECT_MEMORY_PROFILE.vcs` is webrun-vcs's `SMALL_HOST_MEMORY_PROFILE`: on Durable Objects the pack set's delta-base cache drops from 96 MiB to 16 MiB and keeps no base over that, and objects are held whole up to 32 MiB. The webrun-vcs packages move to vcs-core 0.19, vcs-store-files 0.20, vcs-commands 0.23, vcs-transport 0.22 and vcs-transport-lfs 0.16.
- c478b58: The view objects and their React renderer are statewalker/webrun-views' packages: `@statewalker/fsm.process` depends on `@statewalker/webrun-views` (`ClientStub`, `ViewHub`, `serve`, schema forms, ...) and `@statewalker/fsm.process.view-shadcn` on `@statewalker/webrun-views-react` (`ViewsSurfaces`, `SurfaceMirror`, `createRegistry`, ...), which draws with shadcn/ui. Neither package has a `./views` entry any more, and the main entries do not re-export them.
- e2cc7c4: A large file's write is logged by reference (statewalker/statewalker-fsm#227, run layout 3): above 1 MiB, the `write` entry holds the content's SHA-256 and size (`ref`, `size`) in place of `content`, and the content is stored once as the run's LFS object, which the commit reuses. Reading a page of history no longer parses the files' text. Restore, `openFile` with `?at=` and `History.writeContent` resolve the reference. `RunRepository` gains `storeObject` and `openObject`. Runs of layouts 1 and 2 still read, line by line; a resumed run goes on in layout 3, as #243 does for layout 2.

### Patch Changes

- fb951d9: `AgentCall` carries the reason its prompt shows as a field (#417): `previousReason` on a revisit, `enteredReason` on a first visit, set exactly when the prompt has the block, so stand-ins and adapters no longer parse the prompt's heading. Isolated stand-ins receive them too. DocSection's stand-in reads the field.
- 713517c: An agent state gets only the tools its chart lists: the `claude` preset passes the state's own tools as `--tools` (the new `{ownTools}` placeholder), so a tool the chart does not list does not exist for the agent (#307). The build warns (A1) about an agent state with file outputs and no tool that writes files, and the Summarize example's Draft lists `Write` (#300).
- dadbaf7: An agent call that produces none of its state's outputs, when every one is `required: false`, is a failed step check `agent` (the state sends `failed`) instead of leaving the state waiting forever (#317).
- 7ea0d6e: Two `validate` warnings for agent states. A1 now asks for `Write` when a state has file outputs: listing only `Bash`, `Edit` or `MultiEdit` warns too (#333; `FILE_WRITING_TOOLS` becomes `FILE_WRITING_TOOL` and `INDIRECT_WRITING_TOOLS`). New A2: an agent state that declares as an output a variable its own trigger assigns (a loop counter, a flag) warns, since the agent can write it and a guard on it may never pass (#324).
- e66b5ee: An agent block's `timeout` takes a duration (`"10m"`, `"1h30m"`), as a leaf's `timeout` and `after` timers do, through the same parser (#438): before, a string was silently ignored and the call ran without a timeout. A number stays milliseconds. New `validate` rule A5 refuses any other value, and one over about 24 days (2^31-1 ms, what the call's abort signal takes) or not a whole number.
- 4d43af3: The CLI agent adapter keeps the latest valid `submit_outputs` call: a later empty or invalid one no longer replaces it, and the agent is told why a call was refused. The CLI's own valid output wins over a submission that is invalid or empty (#540).
- abe16fd: The apps' scale sizes and budgets (statewalker/statewalker-root#774) are in `core/budgets.ts`:
  `APP_SCALE` per runtime (from `SCALE_TARGETS`), `CI_APP_SCALE`, `APP_SCALE_BUDGETS` and
  `APP_SEED_CHUNK`. `prepareShape` takes `firstRun`, so a store the host gives again fills with
  the harness's runs a chunk at a time.
- bc0856b: The README names the run objects (`RunObject` with `RunDirectory`) as the apps' default workerd host (statewalker/statewalker-fsm#392), and `EngineObject` as the second shape, for a single-tenant deployment and CellB.
- 125d80a: Archiving a run searches deltas only between the versions of each path (statewalker/statewalker-fsm#230).
  Git's name hash put every log chunk side by side, and the bundle's delta search spent most of an
  archive comparing chunks that are no base for each other. Each blob now carries its whole path's
  hash, and a path with one version is not searched. The bundle stays a git bundle v2 that native git
  reads; it is written several times faster and comes out smaller. The scale harness reports the
  archive's and the reload's store work apart.
- 95091d1: Setting a run's breakpoints again keeps the hits of the ones it keeps unchanged
  (statewalker-fsm#352). `setBreakpoints` replaces the list as before, but a breakpoint given again
  with the same id, kind, scope, filter, condition and hit condition keeps its hit count and its
  condition's last error (enabling or disabling it too), so one debugger's edit no longer resets
  another's counts, and a hit condition such as `== 3` stops where it should. The DAP adapter keeps
  each unchanged breakpoint's id when the IDE sends its list again, so its own counts carry over too.
- d7fd3c0: Cancelling a run with many waiting sub-processes is linear in its instances
  (statewalker/statewalker-fsm#271): whether a run waits for an answer (`RunData.hasOpenRequest()`,
  new) is kept as its data changes instead of copying every record of the run on each data change
  and commit, and a child's cancel while the root runs is a checkpoint, committed with the next run
  commit, instead of a run commit that rewrote the run's instances tree once per child.
- bcadc87: The CLI from source (`scripts/cli.mjs`, `bundleCli`) writes each bundle to a file of its own and
  renames it into place, so calls made at once never run a file another is still writing
  (statewalker/statewalker-fsm#303). A hosted run's `settle` no longer counts a long quiet as a wait
  while a job is at work (an agent call): `fsm-process run` with an ended stdin waits for the call
  instead of quitting with the run still running (#301); `run` takes `--idle` too.
- 20a95c6: Conformance: the explorer's navigation scenario no longer checks that an action based on an older version is refused stale. That is the views layer's rule, and since statewalker/webrun-views#30 only a versioned change refuses it.
- 6c3e74a: The debugger's first open of a run with many sub-processes (statewalker/statewalker-fsm#247): a
  restore reads its instances 32 at once; the history learns which instances ended (and when) from
  its whole-run restores as well as its pages (`history.endedInstances`), and the timeline folds only
  the instances open at its window's first stamp; the timeline reuses the window an ended run's
  history window computed; the Node run store states a listed file only when its size or time is
  read.
- 4b9645c: The debugger computes what it shows of an ended run once (statewalker/statewalker-fsm#236): the
  engine API keeps, per run's last commit, the run's instances restored at its end or at a cursor,
  its history windows and its timelines (`createEndedRuns`, `restoredRuns`), for the 32 asked for
  last. An expand or a pick on an ended run reads no snapshot and no log again. `instances` and the
  session views hand out copies. `sessionReader` takes the restores instead of the history.
- 2be8023: The debugger's panels no longer wait for the timeline (statewalker/statewalker-fsm#246): a
  refresh writes the history, the run tree, the chart and the other panels, then reads the timeline
  apart and writes it when it is read (one read at a time, once more if asked meanwhile). On a
  first open of a run of 1,000,000 entries the history shows in 0.4 s instead of 3.7 s; the
  timeline's first fold still takes its time.
- ee2e6dd: A Debug session's refresh no longer reads the run's whole history (statewalker/statewalker-fsm#235).
  `historyWindow` reads its page only: after a stamp (`history.page`), or, following the run, the
  last page read backwards (`history.lastPage`, `history.entriesBefore`). `timeline` folds the
  window's entries from the visits open at its first stamp, which the engine API's visit index
  (`createVisitIndex`) keeps per instance, with a checkpoint every 1,000 entries. A visit still
  active at the window's last entry has no end in the timeline (it used to read ahead to find it).
- 390150a: A stale entry of an original's dependents record no longer holds its archive for good (statewalker/statewalker-fsm#499). Before the archive is refused, the original's object asks each alternative its record names whether it still reads the run's history (`GET …/<alt>/reads/<original>`, as the run's owner, `run.read` on it). An alternative that never started, whose restart died, whose copy is whole though its completion was lost (statewalker/statewalker-fsm#513), or that was archived loses its entry. One still restarting, or holding its original's copy still fetched shallowly, keeps it, as does one that cannot be asked. A run named `reads` or `dependents` keeps its own routes. The record's stored format is unchanged.
- ea60871: The built package loads again: importing `dist/index.js`, `dist/node/index.js`, `dist/durable-object/index.js` or `dist/conformance/index.js`, or running the `fsm-process` bin, threw `ReferenceError: Cannot access 'ENGINE_API_METHODS' before initialization` (#339). A dynamic import of the `debug` module in the conformance scenarios made the bundler cut that module into a chunk of its own, which imported back from the chunks that needed it. The import is static now, and the module-graph test refuses a dynamic import of the package's own modules.
- 887b559: A run's commits sum up the instances that ended (statewalker/statewalker-fsm#247): one file per
  run commit where instances ended, `ended/<commit stamp>.jsonl` in the run folder (a new stored
  format, `history/ended-instances.ts`; path in `core/layout.ts`), each instance with its status and
  last logged stamp. A whole-run restore reads them, so the debugger's first history window and
  timeline skip the logs of instances that ended before the window. Runs committed before have none:
  nothing is assumed of them.
- c501b94: An ended run's files download once its views are gone: when a run's views refuse (the run ended, or this engine does not advance it), its `a2ui:<run>` channel (`serveViewsChannel`) and its views port (`serveViews`) still serve file transfers, for reading only (`readOnlyFiles`: `openFile`, `openArchive`; uploads refused), as the actor may read the run. A run object serves them for its run once it is not live (statewalker/statewalker-fsm#389).
- cc321aa: An engine object loaded again opens no more runs in its first event than a slice holds
  (statewalker-fsm#533): it began opening them before that event began its slice, so one open came on
  top of it.
- 6e9ca21: An engine object loaded again opens its running runs over its events, not all in its first
  (statewalker-fsm#522): it lists them at start and opens them once it is ready, each admitted by
  its pacer as one commit, so a spent slice goes on at the next alarm. A request naming a run not yet
  opened (an engine API call, a run's views or debugger) opens it first. `hostEngine` takes
  `resume: false` for such a host; debug's `resumeLater` and `resumingApi` do the opening.
- 8aa2610: An engine object's event no longer grows with the number of runs it holds (statewalker/statewalker-fsm#520):
  - `Pacer.begin()` lets the waiting commits go on only as far as the new slice holds them; the rest wait for the slice after, which it asks for. Before, every waiting commit (one per run) went on in the new slice.
  - `engine.start` counts in the pacer's slice as a commit, so runs started at once spread over slices.
  
  1,000 runs started at once in one `EngineObject` on workerd now take 5 events, the largest 16.3 s of CPU on the isolate's thread (19.0 s in 2 events before, on the same machine); 3,000 runs take 15 events of at most 22.3 s.
- 05fdea6: A state entered for the first time by a step with a reason now gets it (#342): `ctx.enteredReason`, and a "Why the process came here" section in an agent state's prompt. A later visit keeps getting `ctx.previousReason`. First-visit reasons are kept in the same per-state `reasons` of snapshots and history, so stored runs stay readable. Isolated handlers (Worker Loader) now get both reasons in their context too.
- ff37901: The explorer's runs at 10,000 runs on Node (statewalker/statewalker-fsm#256): the Node run store
  lists a folder and reads a small file with synchronous calls, not a thread-pool round trip per
  entry (the run index's revalidation and its first read); the run index reads its entries 32 at
  once and the OPFS run store asks for a folder's file sizes 64 at once; `more` lists the runs once.
- 195f51d: The explorer keeps its Start form, and what was typed into it, when the process already on it is chosen again (statewalker/statewalker-root#768). Choosing it replaced the form, so a person's drafts (and the apps' end-to-end tests under load) could be wiped while typing, and the next Start refused as empty.
- 7cfb8d7: A failed instance file write logs no `write` entry (statewalker/statewalker-fsm#168). The file is stored first and its entry appended after, so a write the store refuses throws to the handler and leaves the history as the live run saw it: a restore at any stamp, or a resumed run, never shows the refused content. The `data.written` event is emitted only once the file is stored and no longer carries a `stored` promise.
- 576b6cb: A run's files stream through the run store in 256 KiB extents (statewalker/statewalker-fsm#227): a handler's file is written, logged, committed and read back without being copied whole. The commit streams a large file into its LFS object and skips an object that is already stored. The SQL store writes the chunks it is given without copying them whole. A long log entry (a large file's text) is written as a chunk of its own.
- ba64e4a: Instances can nest past the file name limit (statewalker/statewalker-fsm#216, the human's option B1). An instance folder keeps its instance path as its name up to 254 characters (`INSTANCE_FOLDER_LIMIT`). A longer path, nested past about 126 levels, names its folder `~<40 hex of its SHA-256>`, and an `instance.id` file in that folder holds the path. Every run stored before is unchanged, so no migration is needed. All of this stays behind `core/layout.ts`: `instanceFolderName`, `instanceIdPath`, `encodeInstanceId`, `instanceOfFolder`.
- 82927dc: A history page costs what it holds, not the history's length (statewalker/statewalker-fsm#248).
  The history log keeps each instance's chunk names between reads instead of listing its log folder
  on every read (a stat per chunk on Node): its writers add the chunks they start, and a reader lists
  again only at the end of a log that has not ended, or when a kept chunk reads empty (the run folder
  was removed). Reading a whole history page by page no longer grows faster than linearly.
- b70212b: History queries (statewalker/statewalker-root#647): a run's history as Datalog facts
  (`historyFacts`), the named queries `alive`, `visits` and `lastWrite` (`queryHistory`), and
  `api.query` on the engine API, within history query limits (`HISTORY_QUERY_LIMITS`, a host's
  `queryLimits`, narrowed per query). The Datalog engine is a local copy of
  `@statewalker/webrun-datalog` (`src/datalog`) until that package is published.
- c717a60: Kept history query facts no longer pass over an entry stored late on a running run
  (statewalker/statewalker-fsm#466). A run's instances log at once, so an entry may be stored after
  one another instance stamped later. `History.storedThrough(run)` gives the stamp up to which every
  entry the history stamped is stored, and a running run's fold keeps only the entries up to it. The
  few after it fold into a throwaway extension for each query (`HistoryFactFold.extended`), and the
  next query reads them again. A run the history records nothing of keeps folding as before: once
  found ended, it is folded again from its first entry, once.
- de632c3: History queries keep each run's facts (statewalker/statewalker-fsm#348): `api.query` no longer reads
  and derives the run's whole history on each query. The engine API keeps a `HistoryFactFold` per
  run (only the tables the named queries read, each entry's stamp and the variables' values) and
  folds on from its last entry; a run that ended is read once more when first found ended, then
  never. The folds kept stay within a budget of their estimated bytes across runs
  (`createEngineApi({ queryFacts: { bytes } })`, `QUERY_FACTS_BYTES`; `queryFactBytes` of 20 MiB in
  `DURABLE_OBJECT_MEMORY_PROFILE`). A query's database holds only the tables it reads
  (`NAMED_QUERY_TABLES`), so `maxFacts` counts those. `queryFacts` runs a named query over a fold;
  `historyFacts` and `queryHistory` give what they gave.
- 4c307f6: A join over `child:*` reads only the children that changed (statewalker/statewalker-fsm#217). A visit keeps its trigger input from one evaluation to the next (`TriggerSnapshot`), so a kind that only grows is read just for its new keys and the keys that changed. The engine also builds each child's `child:` value once per change, frozen and handed over without a copy, and lists a parent's children from an index. Triggers are written as before. The scale work counts `triggerValues`, the values read afresh for triggers, and the CI sweeps check that it grows linearly.
- 1942770: Instance paths have one owner (statewalker/statewalker-fsm#179): `core/layout.ts` exports
  `ROOT_INSTANCE`, `childInstancePath`, `instanceDepth` and `isWithinInstance`, and the engine, the
  history and the debugger build and compare instance ids through them; `SURFACE_ROOT` (hitl) names
  the A2UI root component's id. The format guard now also fails on a `root` literal or a hand-built
  child id outside the owner. No behaviour or stored format changes.
- 959a1e8: A scripted stand-in runs again when the engine is bundled with kept function names (esbuild's `keepNames`, as wrangler and CellB bundle): the isolate's worker module defines the `__name` helper that such a build calls inside the functions it takes from the engine's source. Before, every isolated stand-in failed at once with "__name is not defined".
- cac4306: Isolated stand-ins work when the engine is built with kept names and minified (`wrangler deploy --minify`, #368): the functions the isolate's worker module takes from the engine's source no longer contain a construct a build wraps in its renamed `__name` helper, and the shim's stand-in for that helper is gone. A test builds the engine with kept names, kept names and minify, minify alone, and lowered to ES2019, and runs stand-ins, triggers, local context answers and the trigger helpers through each.
- f609c8f: The isolated loader's pool runs a call once more, on another worker, when its worker died before
  taking the call up (statewalker/statewalker-fsm#467). A worker that died while idle (an uncaught
  error an earlier call left behind) is seen dead only once its error reaches the main thread: on a
  busy machine, the next call could be lent to it first and failed with the earlier call's error.
  The worker now says `took` before any of a call runs. The pool decides only once every message
  of the dead worker is in (`IsolateWorker.onExit`; Node's `exit` comes after its ports drain), so
  a call that ran is never run again. A runtime without `onExit` (Web Workers) does not run calls
  again. A call stopped by the step budget is not run again either.
- 4d0058e: A child instance is no longer unloaded while the end of its job is being stored (statewalker/statewalker-fsm#535). With a slow run store the hot set could drop it between the job's end and its trigger being told: it then went on twice, and its next spawn failed with "out of the hot set". A job's end now counts as work under way until it is stored and told, also when a person decides an interrupted job.
- a9dff49: Large files are no longer held whole by Restart from here or by loading a run bundle: the alternative's files are copied, and compared with the original's, as streams (LFS objects by their SHA-256), and a bundle's checkout streams each file from its blob or LFS object. `storeObject` stores a new LFS object through the LFS store's hashing `put` (vcs-transport-lfs 0.15), so a file rewritten while a commit reads it is stored as read, with no retry; an object already stored still costs one read and no write.
- 77279da: A handler's write that lands after the history dropped the run's recording (every instance ended,
  the write was in flight when its visit was cancelled) is committed (statewalker/statewalker-fsm#291):
  the history goes on from the run as stored, so the write's entry is stamped after the run's last
  one and the run repository's head covers it.
- 2c019af: `leaseRunLock` takes a `now` option, the clock its leases read (`Date.now` by default), so a test can stand for a stall past the renewal margin without a wall-clock window (#378).
- 59bb8c3: The run lock's abandoned-lease scenario (`runLockSuite`) holds on slow runners
  (statewalker/statewalker-fsm#196): the abandoned holder's loss is checked by its own handler right
  after the lease expires, and its release is judged right after the takeover, while the new lease is
  fresh. The scenario no longer waits a ttl in between, where a stalled event loop made the new holder
  lose its own lease and the check blame the old one. What it checks is unchanged.
- db8df4c: `readLibrary` (and so `fsm-process validate` and `build`) skips every folder whose name starts with `.`, as it skipped `node_modules`: a run home kept in the library (`--home procs/.home`) is no longer read as a process (#302).
- 1ed9941: The debugger and the explorer no longer reload back to back while a run moves
  (statewalker/statewalker-fsm#250). A live run's changes refresh a debugger connection at most once
  `liveRefreshMs` after its last reload ended (`createDebuggerViews` option, 100 ms), and the engine's
  events refresh the explorer at most once per `refreshMs` after its last reads ended (`createExplorer`
  option, 100 ms): the first change at once, those after it together. Refreshes a person asks for are not delayed. On OPFS the reloads were
  about half of a run's time (24 sub-processes: 1.9 s to 1.4 s until the debugger shows them done).
- 6e942fe: An isolating loader's worker loads its bundle within the larger of the calls' wall budget and `LOAD_WALL_FLOOR_MS` (10 s), not the calls' budget alone: under a small wall budget (200 ms) a cold worker on a busy machine was stopped while loading, and the wall-budget scenarios failed intermittently in Chromium (statewalker/statewalker-fsm#211).
- 40ae123: The Node run store replaces a small file without renaming over it (statewalker/statewalker-fsm#206).
  On ext4 a rename over an existing file forces a writeback, which took most of a long run's time.
  The store now parks the old file under a hidden `.webrun-old-<name>`, renames the new one in, and
  removes the parked one. While a file is parked and missing (another host reading meanwhile, or a
  crash between the two renames), the store's readers take the parked file for it. A crash leaves the
  old content or the new one, as before. After a power loss, a file just replaced can come back empty.
  The scale scenario's 30,000-entry run takes 3.1–3.2 s instead of 7.2–8.6 s.
- 38200c7: The OPFS run store makes fewer round trips to the browser process (statewalker/statewalker-fsm#484). The scale scenario at `CI_SCALE / 10` runs about 20% faster under load and about 7% faster idle. The on-disk layout is unchanged.
  - **New files** are written in a Worker through a sync access handle (one asynchronous call instead of a writable stream's three), still to a hidden sibling moved into place. `createExclusive` checks the path once, just before that move, under its Web Lock (native `move()` overwrites a file, so the check stays).
  - **`move` of a file whose handle is cached** is the native `move()` alone. The old lookups run only when it fails. A file just created or moved keeps its handle.
  - **`read` reuses the `File` an `exists` or `stats` just took** of the same file (once, within 250 ms), instead of taking another. A rewrite, move-over or removal since makes it fail and the read looks again. The store's own changes drop it.
  - A lookup that finds nothing no longer scans the whole handle cache.
- 9ba10ba: The OPFS run store looks each path up once: it caches folder and file handles instead of walking every path from the OPFS root, and stays correct when another context removes what it cached. Engine scenarios on OPFS run about twice as fast. It now depends on `@statewalker/webrun-files` rather than `@statewalker/webrun-files-browser`.
- 2d0e1c9: The OPFS run store never shows a file before its content (statewalker/statewalker-fsm#267): a new
  file is written whole to a hidden sibling and moved into place with the native `move()`, so a
  reader in any context no longer sees it empty while its first write is open (a job record read
  mid-creation failed with `Unexpected end of JSON input`). A run-store port test pins it for every
  store.
- 54a9b01: `opfsRunStore`'s listings no longer show Chromium's swap file (`<name>.crswap`) while a file is rewritten, so a caller listing a folder and reading each entry never meets it.
- 7e6770d: The `outputs` step check no longer fails loops (#304): a state's first visit in an instance must change each required declared output, as before, while a later visit only needs it present; a variable the trigger's proposal assigns counts as produced even when its value is unchanged.
- 40ed0d2: The build reads process code's exports and proposed events from its tokens (#306): P2 counts only literals in event position (what a trigger's own function returns, through ternaries, `&&`, `||`, `??` and the local helpers it returns the call of, and an `event:` field), not strings in nested callbacks, arguments, comments or other strings; P3 no longer counts `export function` inside a string as an export.
- bb0d1a2: An agent's prompt gives the reason its state's previous visit ended under "How the previous visit ended", no longer as "Your previous attempt was rejected … Fix exactly this.": a reason can be about the inputs (a later state sending a person's answer back), not the agent's work (#323).
- 1c96878: Run repositories are repacked (#414): the history packs a run's loose objects (one stored file each, a SQLite row on a Durable Object) every 1,000 commits while it runs and at the commit of its end (from 1,000 loose objects: a short run's few stay loose), streamed through webrun-vcs's `writePack` into the pack set under the memory profile, its delta search between the versions of a path, so an archived run's bundle reuses stored pack entries. A repack lists the loose objects and reads only the loose commits and trees for their paths, never the whole history, and packs at most 25,000. New `createHistory` option `repack` (`{ every, objects, atEnd, pace, onError }`, or `false`); `RunRepository.repack({ maxObjects, admit })` and `looseObjects`; `Pacer.admit(cost)` counts other work in commits, and a new slice begins only the work it holds. The Durable Object hosts admit each repack through their pacer, so a slice's repack has an event of its own.
- 530d001: The scale scenario in the replay-everything mode runs at its own size, `REPLAY_SCALE_SIZE` (5 children, 1 waiting, 50 entries; `scaleSizeOf`), below `CI_SCALE`'s floors: it reloads the run twice at every checkpoint, and took over the CI test budget in workerd (statewalker/statewalker-root#773).
- cfbb515: A restore at a stamp starts from the nearest snapshot checkpoint (statewalker/statewalker-fsm#245):
  while it folds an instance's log from the last run commit, it keeps the instance's snapshot and
  logged files every `restoreCheckpoints` entries (1,000, a `createHistory` option) in memory
  (`history/restore-checkpoints.ts`); a later restore from the same commit starts there. Stepping
  back in a run of 1,000,000 entries: the first step still folds from the commit (about 4 s on
  Node), every later step or step forward about 20 ms instead of 4 s. Nothing is stored.
  
  A run commit also happens once 10,000 entries were logged since the last (`commitEntries`, a
  `createHistory` option), as well as once `logTimeout` passed: a fast run's restore at a stamp then
  folds at most about that many entries from its commit.
- bd872a9: A restore at a stamp below an alternative's branch point fetches what it reads: inside a migration's act, at the act's end commit (with the files the caller asked for), in one batch; the blobs of large snapshot data in one more batch; never the snapshots of instances restored from a checkpoint (statewalker-fsm#521).
- 9e14c66: Restart from here across objects ships a run's working files once (statewalker/statewalker-fsm#489). `bundleRun` now leaves out of the copy every working file that the bundle's head commit holds as it is: the unbundle checks that commit out. The copy carries only what the commit does not hold, such as the log and checkpoints written since it and the records kept beside the run. Each file is compared with the head byte by byte, streamed, an LFS file with its object: hashing the LFS files in JavaScript cost more time than the bytes it saved. The copy's format (`encodeRunCopy`/`decodeRunCopy`) is unchanged.
- bb67370: The git route's upload-pack finds the objects a concurrent repack moved into a new pack (statewalker-fsm#505): it opens the run repository as a bundle does, through one repack-safe reader whose history, and vcs-transport's pack export over it, read through the retrying object kernel.
- ef519c2: The history keeps the run index in memory (statewalker/statewalker-fsm#231): `history.runs()` reads
  every index entry on its first ask, then only the entries this history rewrote or removed, and,
  with `runIndex.revalidate` (on by default), those another writer of the store added, changed or
  removed, found with one list of the index. The explorer's refresh no longer reads one file per run.
- 06b098e: A checkpoint writes `run.json` only when a field other than its `stamp` changed
  (statewalker-fsm#265): rewritten at every leaf entry with its `pinned` closure, it made a run's
  write traffic grow as the square of its depth (19.9 MB of `run.json` at depth 300, now 44 KB).
  Its `stamp` may be older than the checkpoint's; restores take the latest of it and the snapshots'.
- c8a542d: The scale scenario measures its answers phase apart from the root's loop
  (statewalker/statewalker-fsm#199). The phase used to end with `history.settled`, which waited for the
  root's whole loop that the last answer sets off: about 99% of the "answers" time was the loop. It
  now ends at the root's step out of `Spread`.
  - `ScaleMeasures.phaseWork` counts the work of each phase (`spread`, `reload`, `answers`, `loop`).
  - `answerMs` (wall time per answer, a warning) and `answersCpuMs` (gated) come with the new
    `SCALE_BUDGETS.answerMs` and `answersCpuMs`.
  - The answers phase's work is gated against the new `SCALE_ANSWERS_WORK_BUDGETS`.
  - The new `overScaleWork` names every work budget exceeded, the whole run's and the answers phase's.
- 4de5237: The scale scenario's continuation completes after one loop visit (statewalker/statewalker-fsm#259): its `Loop` writes what the run's did not, so the declared output changes, and its check shows the continuation's `reasons`. Its replay-mode size (`REPLAY_SCALE_SIZE`) drops to one loop visit, 25 entries.
- 90f8002: The scale scenario's gate checks what does not depend on a CI runner's latency
  (statewalker/statewalker-fsm#195):
  - **Work:** `runScale` counts the scenario's work (run-store calls and bytes, handler calls,
    trigger evaluations: `ScaleMeasures.work`, `conformance/scale-work.ts`). The counts are the same
    on every runner and are gated against the new `SCALE_WORK_BUDGETS`.
  - **CPU time:** when the host gives `ScenarioHost.cpuTime`, `runScale` measures the CPU time of the
    scenario and of the reload, gated against the new `SCALE_BUDGETS.cpuMs` and `reloadCpuMs`.
  
  `overBudget` now checks CPU, the next page and the work. Wall `totalMs` and `reloadMs` are
  reported by the new `wallWarnings`, not gated.
- 530d001: `SCALE_LIMITS.browser`: the limits the browser sweep found (a Worker on OPFS, statewalker/statewalker-root#773), every browser target met.
- 4f59b33: The scale harness measures operations at scale (statewalker/statewalker-root#772): `runOperations`
  prepares a shape of the harness (`prepareShape`, now shared with `runShape`) and runs a group of
  operations on it, each measured on its own and checked: reload, cancel and terminate a live tree,
  history paging and a full read, restore at an old step (time travel), archive and reload, Restart
  from here, and migrating every run to a changed process. The sizes are in `core/budgets.ts`
  (`SCALE_OPERATION_SWEEPS`, 10x past the Node targets; `CI_SCALE_OPERATION_SWEEPS`, under 1 s each
  in CI). `pnpm scale:sweep <group>` or `--operations` runs them and tables each operation
  (`operationsReport`). The conformance `setup` takes an `archive` store.
- b491cfd: A hosted run (`HostedRun.settle`, so `fsm-process start` and `answer`) no longer reports `waiting` while an agent call or a handler is at work in another instance: a request one child opened while a sibling's agent call runs is a wait only once that call is done (#361). New `engine.working(run)`: the instances with work in flight that do not wait for a person.
- 17b290d: A read of the run's shared data gives a file's content with its own version: reads now run in turn
  with the versioned writes. On a slow store (the Node run store, on disk) a write that ended while a
  read was reading lent its new version to the old content, and a later write on that version
  overwrote the newer content (statewalker/statewalker-fsm#173).
- 485acf1: An engine built for a target below ES2018 is refused, naming the floor, when it makes the source it ships to isolates (#423): before, such a build failed inside a run with "__spreadProps is not defined". Such a build still imports and builds process code (the trigger helpers have no spread): the shim's source is made on use, so only loading a process into an isolate refuses; the `/durable-object` entry, whose `SHIM` export is the shim's source, refuses as it loads.
- fe809ae: The Durable Object's hibernating WebSockets go through each shape's owner (statewalker/statewalker-fsm#180):
  mux envelopes through `adapters/wire/channels.ts` (`encodeEnvelope`, `decodeEnvelope`,
  `openEnvelope`, `messageEnvelope`, `openedChannelOf`, `closedChannelOf`), the A2UI hello and
  surface frames through the new `hitl/a2ui-frames.ts`, and the socket attachment through the new
  `durable-object/attachment.ts` (a codec with its reader and writer, and a format entry). The format
  guard fails on any of them built by hand elsewhere. No behaviour or stored format changes.
- c2687ad: A spawn job that cannot be written or started fails its spawning state (step check `spawn`, with the store's error) instead of leaving the run waiting forever (statewalker/statewalker-fsm#216). A job whose record the run store refuses fails with the store's error, and the change is reported even when its failure record cannot be stored.
- 1c920e0: The Durable Object SQL run store does less per write (statewalker/statewalker-fsm#226): a write is
  one transaction (file ids come from memory, `next_fid` is written in the transaction that points
  the path at the new id), and it looks up only the closest folder of a file instead of every
  ancestor. A write of a file into an existing folder: 5 statements and 1 transaction, down from
  9 statements and 2. The stored layout is unchanged.
- c867101: The SQL run store copies out a part of an extent that a ranged read returns, so a reader keeps only the bytes it asked for (#452). The pack window cache keeps 64 KiB reads, and views of 256 KiB extents held four times the bytes it counted. On workerd-runs, Restart from here of a 148 MiB run now leaves 10.6 MiB of ArrayBuffer backing stores live instead of 41.2 MiB, and the cache's 32 MiB limit now bounds them as the run grows.
- af25da6: A scripted stand-in reads its state's declared input variables from `call.inputs` (new on every agent call, #312). Reading a name the state does not declare still gives `undefined`, and now leaves a warning in the call's events (in the engine's isolate and in an isolated stand-in's worker); the build warns about it too (P9).
- bdc1c71: Every read of file text decodes with a decoder of its own (statewalker/statewalker-fsm#273).
  Modules that shared one streaming `TextDecoder` corrupted two reads in flight: a character cut
  between two chunks of one file was completed with the other file's bytes. Text decoding now has
  one definition, `utf8Text` (a read's whole text) and `utf8Decode` (whole bytes) beside
  `utf8Lines` in `core/extents.ts`, and a guard test fails when another module makes a decoder.
- 506c6fb: A data change recomputes only the timers of the instance it changed, not those of every live instance of every run (statewalker/statewalker-fsm#224). Each run keeps its members' next fire times, and the engine keeps its runs' (`Earliest`, `core/earliest.ts`). All of them are scanned again only when the earliest timer moves later.
- cad2bd8: A trigger's read of a file below a watched `file:` or `shared:` key (`d.get("shared:/gate/a.json")` with `watch: ["shared:/gate"]`) now throws `read of … outside the declared watches`, as with `shared:/gate/*`, instead of giving `undefined` silently: that file was never read for the trigger (#335). Paths below a watched `var:` key are read as before.
- 95aa786: New `validate` rule A3 (#418): a leaf with its own `agent` block and no `prompts/<State>.md` is an error (it would run as a plain leaf and wait for outputs no agent writes). A composite's `agent` block still only gives defaults to its descendants.
- cc9b688: `validate` no longer crashes on a malformed chart entry (#434): a `null` (or a non-object) in a state's `inputs`/`outputs` lists, an entry without its `name` or `path`, a `states` or `transitions` that is not a list, or a malformed entry in one (which crashed the continuation check), is now an F2 error naming the process, the state and the entry.
- 7c0fc70: Three new `validate` warnings, from the fsm-process-from-description evaluations. A4: an agent state that can be visited again (a send-back or a loop) and declares file outputs lists `Read`, since Claude Code's `Write` refuses to overwrite a file the agent has not read (#420). P10: a leaf declares an event its trigger never returns, checked only when every value the trigger returns is a literal (#427; `returnedEvents` gives a trigger's events and whether they are all it returns). P11: a handler reads a variable its state declares neither as an input nor as an output (#436). `fsm-process validate --strict` fails on warnings too; without it, warnings never fail it. The examples declare what their handlers read and list `Read` on their re-visited agent states.
- 7d2c619: A run's commits keep each instance's open visits (statewalker/statewalker-fsm#246): one file per
  run commit, `visits/<commit stamp>.jsonl` in the run folder (a new stored format,
  `history/visit-checkpoints.ts`; path in `core/layout.ts`), each instance that logged since and
  still runs, its last stamp and the visits open then. The debugger's visit index starts from them
  (`history.visitCheckpoints`), so a first timeline of a long run folds from the last commit before
  its window, not from the first entry. A state's visits and their fold (`TimelineVisit`,
  `VisitFold`) now live in the history; the debug module re-exports them. A run resumed by another
  host keeps none for the instances it did not start.
- 4d43af3: A trigger that watches all shared data (`shared:/*`) or all files (`file:/*`) no longer fails the run with `not a data key: shared:` (#539).
- f6564dc: On `@statewalker/webrun-views` ^0.3.0 and `@statewalker/webrun-views-react` ^0.4.0: a surface's Card pads its content once, so the request cards lose the empty band above and below them.
- cc93392: A wide run's history work grows linearly with its children (statewalker/statewalker-fsm#289): a
  run commit, due by time or by entries, waits until the entries since the last one are 4 per
  instance it takes beyond the first, so interleaved children are no longer taken by nearly every
  commit; and `history.page` remembers, in memory, where each instance stood when a page was cut,
  so the page from its `next` opens an instance only once its entry is due instead of re-reading
  every instance's log on each page.
- bac7cf2: A run with thousands of children side by side no longer costs CPU that grows with the square of its children (statewalker/statewalker-fsm#272). A trigger is evaluated once for all the changes made to its data in one turn of the event loop, not once per change, so a join over `child:*` reads its children once per burst of changes. The first evaluation, when the visit's handlers finish, and timer wake-ups stay immediate. A child finds its spawn job, and a new child's id is checked against the recorded ones, through an index rather than a walk of every job. The scale work counts `triggerInputs`, the values and entries handed to evaluations, and the CI sweeps check that it grows linearly.
- 8b020b3: `ShapeMeasures.processCpu` (statewalker/statewalker-fsm#510): where a host splits a process's
  CPU by thread (the workerd sweep), `cpuMs` and `eventCpuMs` count the thread that runs the
  isolate, and `processCpu` holds the whole process's CPU, V8's helper threads' part of it, and the
  whole process's largest event. `sweepReport` tables them beside the isolate's.
- 7119b32: The scale harness runs under a pacer when its host gives one (`ScaleHost.pacer`, passed to every
  engine of `setup`), and a point's `ShapeMeasures` carry `events` and `eventCpuMs` where the host
  spread its run over events. `overLimits` judges such a point by its largest event, and the sweep's
  table shows both (statewalker/statewalker-fsm#295).
- Updated dependencies [11e5e26]
  - @statewalker/fsm@0.39.4
