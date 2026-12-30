# @statewalker/fsm.process

The FSM process engine: it builds and runs **processes** written as folders of a **process
library**. Specified in
[statewalker-root#650](https://github.com/statewalker/statewalker-root/issues/650); terms are those
of statewalker-fsm's `GLOSSARY.md` (on the `protos` branch). What it holds: the `definitions` module
(build and load), `core` and `history` running a process to its end, run repositories on webrun-vcs
(`adapters/vcs`) with restore at any stamp and resume, sub-processes and shared data, asking people
(`hitl` and `views`: state data served as view objects through the A2UI profile,
`@statewalker/webrun-views`),
and agent states (`agents`: the agent-adapter port, scripted stand-ins and answerer agents).

From a written process (documents, checklists, agent skills) to a running one, step by step:
[docs/from-description-to-run](docs/from-description-to-run/README.md).

## Entries

| Entry | Holds | Runs on |
|---|---|---|
| `@statewalker/fsm.process` | the portable engine, its portable adapters and the browser's (OPFS run store, Web Locks run lock, MessagePort views) | every runtime, no `node:` imports |
| `@statewalker/fsm.process/node` | `nodeBundler()` (native esbuild), `readLibrary(dir)`, `nodeRunStore(dir)` (Node FilesApi with `append`), `leaseRunLock(store)` (the clock is the main entry's `systemClock()`), `createNodeHost`, the CLI agent adapter (`cliAdapter`), the stdio and WebSocket connectors, the engine server (`serveEngine`), the `fsm-process` CLI (`runCli`, bin `fsm-process`) | Node |
| `@statewalker/fsm.process/conformance` | `scenarios` (engine scenarios) and one port suite per port | every runtime; no test framework |

A host runs the conformance suite with its own runner, passing its ports:

```ts
import { scenarios } from "@statewalker/fsm.process/conformance";
for (const s of scenarios) test(s.name, () => s.run({ bundler, runStore: () => myRunStore() }));
// optional: checkFrame(direction, frame) checks the A2UI frames of the hitl scenarios (web_core)
// and each adapter against its port's suite: clockSuite, accessPolicySuite, processLoaderSuite,
// runStoreSuite, runLockSuite
```

A host's own scenario tests use the same helpers: `setup(host, files, options?)` builds a library
and creates an engine (with its history, and state views on request) over the host's run store with
a manual clock; `user` is the person the scenarios act as; `readEntries(history, run, instance?)`
reads a run's history entries without their stamps (`test/conformance-helpers.test.ts`).

### The replay-everything mode

Process code must be idempotent ([docs/authoring.md](docs/authoring.md)): the engine may reload a
run at any checkpoint and run its active handlers and triggers again. The replay-everything mode
checks it. After every checkpoint of every engine that `setup` creates (each leaf entry, and each
checkpoint during an exit), it copies the run store and reloads the run there twice, with new
engines and a later clock: each reload re-runs every active handler and evaluates every trigger
again, and the two rests must be equal (what the engine holds for each instance, every data and
shared file). Within each reload, the engines load the process through a checking loader: every
trigger is evaluated twice on the same data (the answers must match, the data must be left as it
was), and every exit handler and cleanup kind runs twice (the second run must change no variable
and no file). A reload that does not rest within 15 s fails. The run under test continues
undisturbed.

```ts
import { runScenario, scenarios } from "@statewalker/fsm.process/conformance";
for (const s of scenarios.filter((s) => s.replay)) {
  test(`${s.name} (replay)`, () => runScenario(s, host, { replay: true }));
}
```

Every scenario of the suite says whether it runs in the mode (`replay: true`, or `false` with a
comment saying why: it starts no run, it counts calls to the host's executors or agents, which the
reloads call too, or it waits for something only the scenario gives); Node, the browser and
workerd run every marked one in it. `runScenario` also fails if the mode checked no checkpoint (the
scenario made no engine through `setup`). A host's own test drives the mode itself:
`replayEverything()` goes in the host as `replay`, and `replay.verify()` throws its first
`NonIdempotentError`. The negative controls (the `replay:` scenarios) each pass without the mode
and fail in it: a handler that counts its runs, one that appends to its file, one that appends to
a shared file, a trigger with hidden memory, a trigger that writes (through a handler's context it
kept; workerd's isolates refuse that write themselves), an exit handler that counts its runs, a
cleanup that appends to a file.

## The explorer's projection

`createExplorer` serves the explorer's surfaces (`explorer/contract.ts`) over its own view hub,
one per connection. A host that has its own view objects, such as the platform's FSM fragment
(statewalker/statewalker-root#785), calls the same projection as plain functions over an actor's
API (`api.as(actor)`). They are in `src/explorer/projection.ts` and exported from the main entry:

| Function | Surface or action |
|---|---|
| `readLibrary(api)` | `library`: the processes the actor may start |
| `readRuns(api, { runsPage, floor })`, `floorAfter(listed, cursor, runsPage, floor)` | `runs`, and `more` |
| `readRun(api, run, charts?)`, `openRequests(api, run)` | `run` |
| `startForm(definition)`, `parametersFrom(parameters, value)` | `choose` (the Start form's drafts) and `start` |
| `endRun(api, how, run, can)` | `cancel` and `terminate` |

## The debugger's projection

`createDebuggerViews` serves the debugger's panels (`debug/debugger-contract.ts`) over its own view
hub, one per connection. A host that has its own view objects, such as the platform's FSM fragment
(statewalker/statewalker-root#786), calls the same projection as plain functions over an actor's
API. They are in `src/debug/debugger-projection.ts` and exported from the main entry:

| Function | Panels or actions |
|---|---|
| `readDebugger(api, target, session, shared, { groupPage }, charts?)` | every panel's model and `context` but the timeline, of a run (through its Debug session) or a definition |
| `readTimeline(api, session, { maxTracks })` | `timeline`, read apart (statewalker-fsm#246) |
| `debuggerAction(api, place, panel, action, input)` | every action: does its work, or throws its refusal |
| `applyDebuggerEffect(shared, effect)` | applies what an action leaves to the host (the session's expanded groups, console results, started run); true when the session's connections must re-read |

The host attaches or joins the Debug session, watches a live run, and keeps one `DebuggerShared` per
session. Bind the actor with `bindActor(api, actor)` rather than `api.as(actor)` when `api` may be a
wrapper spread from another API: `as` stays bound to the API it was spread from.

## Run lock

The optional `RunLock` port decides which host advances a run: `acquire(run)` gives a `RunLease`
(`held`, `onLost`, `release`), or undefined while another host holds it. A locked run may be read
by anyone, never advanced by another host. On Node, `leaseRunLock(store, { ttl })` keeps one lease
file per run, `<store>/locks/<run>.lease`:

```json
{"version":1,"run":"r1","holder":"<uuid of the lock>","pid":123,"host":"<hostname>","ttl":30000,"acquiredAt":0,"expiresAt":0}
```

- Taken by writing the lease whole to a temporary file and linking it into place (`link` fails when
  a lease exists, and no host ever reads a half-written one).
- Renewed every `ttl / 3` (default ttl 30 s) by a temporary file renamed over the lease, only while
  it is still ours and more than `ttl / 4` from its expiry; past that margin its holder has lost it
  (`onLost`) and stops advancing the run.
- Taken over by another host only after `expiresAt`: the expired file is renamed to a unique
  tombstone first (one rename wins); if the renamed file is not the lease judged expired, it is
  linked back and the takeover gives up (if something is there already, the tombstone stays). A
  tombstone younger than `ttl` means a takeover is under way: a host that just created the lease
  gives it up again. A file that is not a lease counts as held until `ttl` after its last change.
- `lease.held` is bounded by time: it reads false from `ttl / 4` before expiry, even when the
  renewal timer is late.

## Node host

`createNodeHost({ home, policy, actor? })` is a Node host in one folder: the run store
(`runs/`, `index/runs/`), the published bundles (`bundles/<hash>/`, with
`index/processes/<name>.json` listing each name's hashes, newest last; nothing is removed) and the
run leases (`locks/`). It advances a run only while it holds the run's lease: `start(process)`
and `open(run)` take it (`RunLockedError` while another host holds it), a lost lease holds the
run's gate, and `close()` holds every gate, lets the writes settle and releases the leases. Any
host reads any run (`host.history.restore(run)`). With `resumeRuns: true` it resumes, when it
starts, every unfinished run whose lease is free (where due timers fire). A hosted run's
`settle({ idle })` resolves `ended`, or `waiting` once nothing happened for `idle` ms;
`answer(request, write)` answers through the A2UI profile as the host's actor.

## Connectors

A connector carries channels over one transport, through `@statewalker/webrun-rpc`'s port
multiplexer: `stdioTransport(input, output)` (newline-delimited JSON; stdout carries frames only)
and `webSocketTransport(socket)` (text messages; any `ws`-like socket). Envelopes are JSON text;
bytes in them (the file transfer streams' chunks) travel as `{"$bytes": "<base64>"}`. The host
side `serveConnection(transport, { views, actor, api?, files?, explorer?, debugger? })` connects
each channel the peer opens by its name, each refused unless the host gives what serves it:

| Channel | Served |
|---|---|
| `a2ui:<run>` | an A2UI profile connection to the run's state views as `actor`, with the run's file transfers on it when `files` is given |
| `api` | the host's engine API handler (`serveEngineApi`, below) |
| `explorer` | the explorer's surfaces (`createExplorer`) |
| `debugger:run:<run>`, `debugger:process:<name>` | a debugger of a run or a process definition (`createDebuggerViews`); closing the channel ends it |

The client side `connectChannels(transport).open(name)` gives a channel a `ClientStub` connects
to. A refused or closed channel aborts its `closeSignal`; closing the transport closes every
channel. A WebSocket server is the host's (for example `ws`'s `WebSocketServer`, calling
`serveConnection` on each connection with the actor it authenticated).

**The Node engine server.** `serveEngine({ host, app?, port?, webSockets, actorOf?, debugger? })`
serves an app's build (a page that reaches its engine with `locateEngine`) over a Node host: the app's files, the
engine file, and on `/connect` a WebSocket per page carrying every channel above. The WebSocket
server is the caller's (`new WebSocketServer({ noServer: true })` of `ws`): the engine depends on
no WebSocket library. Every page is the host's actor unless `actorOf` authenticates it, so the
server refuses a request naming a host it does not answer to (DNS rebinding) and a WebSocket from
another site's page (its `Origin`): it answers to the address it listens on, `localhost` and
`127.0.0.1` at its port, and the `hosts` a proxy in front of it forwards.

## Apps and their engine

An app's page reaches its engine through one connection contract, `EngineConnection`
(`adapters/wire/engine-connection.ts`): `explorer()`, `views(run)` (a run's A2UI views and its file
transfers on one port) and `debugger(target)`, each a port given at once, whose `close()` also
ends what it was opened for on the engine's side. `workerConnection(worker)` is the page's own
Worker (`serveExplorer`, `serveViews`, `serveDebugger`); `webSocketConnection(url)` is a host over
one WebSocket (the channels above; what a port posts before its channel opened is kept). Where the
engine is, `locateEngine(page)` reads (`adapters/wire/engine-file.ts`, the file's one owner):
`?engine=<ws URL>` on the page's address, else `engine.json` served beside the page
(`{"format": 1, "connect": "connect"}`, resolved against the page as a WebSocket of its scheme),
else the page's own Worker. `connectEngine(location, makeWorker)` gives the connection.

## The fsm-process CLI

```
fsm-process validate [library]          # ./processes by default; --strict fails on warnings too
fsm-process build [library]             # validates, builds, publishes into the home
fsm-process start Expense --run r1      # runs until it waits or ends, prints its requests
fsm-process answer r1 details --set title=Taxi --set amount=12
fsm-process answer r1 ok --decline "not mine"
fsm-process inspect r1 --history        # reads any run, even one another host advances
fsm-process run Expense --library processes   # a local single-user host in the terminal
```

Every command takes `--home <dir>` (default `./.fsm-process`); `fsm-process --help` lists the
options. The CLI acts as one user with `singleUserPolicy()`. `run` resumes the home's unfinished
runs, prints each run's surfaces (`clientText`) and its Run control when they change, and takes
typed commands: `answer <request> <json>`, `decline <request> <reason>`, `pause`, `continue`,
`step`, `quit`; with `--stdio` it serves the stdio connector instead, its terminal view on stderr.
`pause`, `continue` and `step` go through the host's engine API (`host.api`), so the stop reason
is recorded, breakpoints apply and every debugger of the run sees the change. `--lease <ms>` sets
the ttl of the run leases the CLI's host takes (30 s by default): a killed CLI's runs stay locked
that long.
`examples/processes` holds a sample library. To run the CLI without building the package, run it
from source with `pnpm cli <command>`, which bundles
`src/node/bin.ts` with esbuild (`scripts/cli.mjs`, about a second) and runs the bundle. A test that
needs the CLI in a process of its own calls `bundleCli(outfile)` from that script
(`test/node/cli-from-source.test.ts`).

## Modules

`src/` is split into modules (`definitions`, `workflows`, `core`, `datalog`, `history`, `hitl`,
`agents`, `debug`, `views`, `explorer`, `adapters/vcs`, `adapters/wire`, the `node` and
`conformance` entries).
`datalog` is a local copy of `@statewalker/webrun-datalog` (statewalker-root#647) until that
package is published: change it there, not here. Each imports
another only through its `index.ts`, along the graph in [`modules.json`](modules.json), which also
lists each module's npm dependencies. `test/module-graph.test.ts` reads every import and fails on
anything the manifest does not list. Only `src/node` may import `node:*` (also enforced by Biome's
`noNodejsModules`).

## Format owners

Each stored format, and each file or protocol shape that had alternatives, is read and written
through one owner module; every other file goes through it, never through its own paths, file
names, regular expressions or ad-hoc JSON of that file. `modules.json` lists each format's owners
and literals, and, for a JSON format (`json`), what JSON its owners encode and decode;
`test/formats.test.ts` fails on a literal outside its owners, and on a `JSON.parse`, a request's or
a response's `.json()`, or a `JSON.stringify` whose text goes to storage or the wire (a write, an
encoder, a send, a `Response` or a request body, or pretty-printed) in a file that owns no JSON
format. JSON that belongs to no format (`jsonExempt`: command-line arguments, what a person typed)
is exempt by file, with why. The guard reads this package's sources and those `formatPlaces`
names: the view package's and the VS Code extension's. The conformance scenarios check the stored
bytes on their own and are not read.

| Format | Owner | Functions |
|---|---|---|
| Run repository layout | `core/layout.ts` | `RUNS_ROOT`, `runFolder`, `runFilePath`, `runRelativePath`, `parseRunPath`, `RUN_RECORD`, `snapshotPath`, `instancesFolder`, `logFolder`, `chunkName`, `chunkStamp`, `chunkPath`, `chunkFile`, `ENDED_INSTANCES`, `endedInstancesPath`, `endedInstancesStamp`, `VISIT_CHECKPOINTS`, `visitCheckpointsPath`, `visitCheckpointsStamp`, `dataFile`, `inputsFile`, `instanceFilePath`, `dataPath`, `dataFolder`, `inputsFolder`, `jobsFolder`, `jobFileName`, `jobKeyOfFile`, `jobPath`, `sharedPath`, `sharedFolder`, `RUN_INDEX`, `runIndexPath`, `runIndexFile`, `runOfIndexFile`, `isRunId`, `isInstancePath`, `INSTANCE_FOLDER_LIMIT`, `instanceFolderName`, `isHashedFolder`, `instanceIdPath`, `encodeInstanceId`, `instanceOfFolder` (an instance folder's name, hashed past the limit, and its `instance.id`), `ROOT_INSTANCE`, `childInstancePath`, `instanceDepth`, `isWithinInstance`, `compareInstances` |
| Data keys | `definitions/data-keys.ts`, `definitions/trigger-api.ts` | what a trigger watches and reads (`var:`, `file:/`, `shared:/`, `form:`, `child:`, `state:`, `clock`, folder and kind patterns) and the one matching rule: `parseKey`, `kindOf`, `dataKey`, `folderPattern`, `isDataKey`, `isWatch`, `affects`, `covers`, `listCovered`, `KEY_RULES` |
| Trigger declarations and the trigger helpers module | `definitions/trigger-api.ts` | `observe`, `subscribe`, `watchFolder`, `isTriggerDecl`, `evaluateTrigger`; `@statewalker/fsm.process/triggers` as the bundler serves it: `TRIGGERS_MODULE`, `triggersModuleSource`, `triggerRuntimeSource` |
| Job records | `core/job-records.ts` | `instances/<instance>/jobs/<key>.json`, versioned and written ahead: `jobStore`, `encodeJobRecord`, `decodeJobRecord`, `newJobRecord`, `jobDigest`, `checkJobKey`, `recoveryOf` |
| Step journals | `core/step-journal.ts` | `instances/<instance>/steps.json`: the step API's records by visit, and the events sent to the instance not yet taken (statewalker-root#884); an event a store took stays until that store's save records it: `loadStepJournal` |
| Step calls of a handler in another isolate (statewalker-fsm#474) | `core/step-host.ts` | the `step` host call: `begin`, `end`, `sync`, `records`, `take`, `save`, `wait`, `cancel`, each answered with the engine's time and the visit's abort; the isolate's side generated from its source: `STEP_HOST`, `stepHostCalls`, `remoteStepWith`, `stepHostSource` |
| Agent call transcripts | `core/agent-transcript.ts` | a turn's slice in an agent job's outcome (`transcript`), versioned: what the call did before the ask that ended its turn, the ask, the files it touched first; joined, the transcript a later turn is given: `encodeSlice`, `decodeSlice`, `pendingOf`, `sliceWriter`, `joinSlices`, `asksIn`, `transcriptUsage`, `toolReplay` |
| Remote handler context data (what a Worker Loader shim answers form, action, job and spawn from) | `core/context-runtime.ts` | what the engine ships with each handler call and the shim answers from, with the owners' own rules generated from their source: `CONTEXT_DATA`, `contextData`, `localAnswersWith`, `contextRuntimeSource` |
| Job tasks and deliveries | `durable-object/job-runner.ts` | what a run object hands a runner and the runner posts back: `encodeMessage`, `decodeTask`, `decodeDelivery`, `deliveryOf`, `taskId` |
| Step budget records (the facts of a failed budget check, statewalker-fsm#115) | `core/budget-records.ts` | a `step` entry's `facts` when a call exceeded its step budget: `BUDGET_CHECK`, `budgetFacts`, `readBudgetRecord` |
| Isolate call protocol (the engine's messages to and from a worker of the isolated loader) | `core/isolated-loader.ts` | `load`, `call`, `host`, `host-result`, `loaded`, `result` messages between the pool and its workers: `isolatedLoader`, `isolateWorkerSource` |
| Trigger records | `core/trigger-records.ts` | an instance snapshot's and a history entry's `triggers`: `newRecord`, `copyRecord`, `storedRecords`, `readRecords`, `recordsKey` |
| Form records | `core/forms.ts` | an instance snapshot's `stateData` (views with their actions and runs, requests with their answers and drafts) and the history entries that change it: `Forms` (synchronous: `open`, `offer`, `show`, `answer`, `draft`, `run`, `expire`, `withdraw`, `end`), `openRequest`, `encodeForms`, `decodeForms` |
| Exit records (cleanups and transitions) | `core/exit-records.ts` | an instance snapshot's `cleanups` and a history `cleanup` entry's record: `newCleanup`, `copyCleanup`, `putCleanup`, `pendingCleanups`, `storedCleanups`, `readCleanup`, `readCleanups`; its `transition` and a history `transition` entry's record: `copyTransition`, `readTransition`, `exitsOf`, `pathOf`, `isMove`, `moveTarget` |
| Built-in cleanup kinds | `definitions/cleanup-kinds.ts` | `BUILT_IN_CLEANUPS` (`removeFolder`, `removeFile`), `BUILT_IN_CLEANUP_KINDS` |
| Run records | `history/run-files.ts` | `run.json`, `snapshot.json`, run index entries: `readRunRecord`/`writeRunRecord`, `decodeRunRecord`, `decodeSnapshot`/`readSnapshot`/`writeSnapshot`, `readIndexEntry`/`writeIndexEntry`/`listIndexedRuns`, `indexEntryOf`, `isHistoryPath` |
| Snapshot blobs (large inline data moved out of snapshots, named by their refs) | `history/snapshot-blobs.ts` | `externalize` (above `INLINE_DATA_LIMIT`, values of 4 KiB or more move out, the largest first, to `instances/<i>/blobs/<sha256>.json`; the snapshot's `refs` names them by JSON pointer), `resolveRefs`; read and written through `history/run-files.ts`'s `writeSnapshot`/`readSnapshot`/`resolveSnapshot` |
| Run archives (a git bundle v2 with its LFS objects) | `adapters/vcs/bundle.ts` | `writeBundle`, `readBundle`, `parseBundle` (`RunVcs.bundle`/`unbundle`, streams: the pack is written and read as it goes, never held): `HEAD` and every `refs/heads/*` (of an alternative's linked worktree: its branch alone, as `main`, with the history it shares, a repository of its own: #458), a delta-searched pack, the LFS objects beside it (`RunBundle.lfs`, archived one file each under `archiveLfsFolder`; bundles of before #411 carried them as blobs named `refs/lfs/<sha256>`, still read); the archive's lifecycle (index entry `archived`, removal, reload) is `history/archive.ts`'s, its path `core/layout.ts`'s `archivePath` |
| Continuation chart key (the root's `continue` end events) and continuation ids | `definitions/continuation.ts` | the chart's root `"continue": ["<end event>"]`: `continuingEvents`, `continuesOn`, `continuationProblems` (rule C1), `continuationId` (`r` → `r.2` → `r.3`); the links `continuedFrom`/`continuedAs` are run record fields (`history/run-files.ts`) |
| Scale budgets and size bounds | `core/budgets.ts` | `SCALE_BUDGETS` (the scale scenario's size and budgets, checked on demand by `pnpm test:scale`), `CI_SCALE` and `CI_TEST_WALL_MS` (the CI scale gate: every scale test in a pull request's CI fits about 2 s), `LOG_CHUNK_LIMITS`, `INLINE_DATA_LIMIT` |
| Write content references (a large file's write entry refers to the run's object, statewalker-fsm#227, layout 3) | `history/write-refs.ts` | a `write` entry's `ref` (SHA-256) and `size` in place of `content` above `REF_THRESHOLD` (1 MiB, the LFS threshold) from run layout `REF_LAYOUT` (3): `refersToText`, `contentFields`, `loggedContent`, `writeRefOf`, `loggedBytes`, `loggedText`; the object is stored by `RunRepository.storeObject` and read by `openObject`; `History.writeContent` gives an entry's text |
| Run checkpoint | `history/checkpoint.ts` | the working `run.json` and `snapshot.json`s of a run folder, the run at its last leaf entry: `writeCheckpoint` (snapshots, then `run.json`), `readCheckpoint` (a torn one is ignored), `uncommitted` (what the next run commit takes, rebuilt from the folder) |
| Ended-instances summary (statewalker-fsm#247) | `history/ended-instances.ts` | one file per run commit where instances ended, `ended/<commit stamp>.jsonl` (path: `core/layout.ts`'s `endedInstancesPath`): a format line, then each instance, its status and its last logged stamp then; read by a whole-run restore to know the ended instances without their logs: `writeEndedInstances`, `readEndedInstances` |
| Visit checkpoints (statewalker-fsm#246) | `history/visit-checkpoints.ts` | one file per run commit, `visits/<commit stamp>.jsonl` (path: `core/layout.ts`'s `visitCheckpointsPath`): a format line, then each instance that logged since the commit before and has not ended, its last stamp then and its open visits; read by the debugger's visit index to fold from there: `writeVisitCheckpoints`, `readVisitCheckpoints` |
| Run commit message | `history/run-files.ts` | `commitMessage`, `commitStamp` |
| Log chunks | `history/log.ts` | `HistoryLog`, `listChunks`, `cutChunk` |
| Run URIs and file references | `core/run-uri.ts` | `parseRunUri`, `formatRunUri`, `runUriPath`, `dataUri`, `inputsUri`, `fileNameOf`, `fileReference` |
| History stamps | `core/stamps.ts` | `createStamper`, `isStamp`, `stampTime` |
| Process library layout | `core/library-layout.ts` | `/bundles/<hash>/…`, `/index/processes/<name>.json`: `writeBundle`, `readBundleFiles`, `readBundleName`, `isPublished`, `indexBundle`, `readLibraryEntry`, `listLibraryEntries`, `isDefinitionHash`, `isProcessName` |
| Migration steps | `definitions/migrations.ts` (the folder: `definitions/source-layout.ts`) | `migrations/<from>-<to>.json` and `.ts` of a process folder, checked by rule M1 and kept in the bundle's manifest (`migrations`): `readMigrationSteps`, `stepsBetween`, `stepId`, `MigrationStep`, `Migrate` |
| Process source folder | `definitions/source-layout.ts` (read and checked by `definitions/validate.ts`) | `process.json`, `process.fsm.json` and the definition folders of a library's process folder: `SOURCE_FILES`, `SOURCE_FOLDERS`, `folderOf`, `isDefinitionFile`, `isInCodeFolder`, `promptFile`/`promptOf`, `surfaceStateOf`, `sourcePath` |
| Request surfaces | `hitl/surface-model.ts` | surface ids and the data-model paths of a request or view surface: `surfaceIdOf`/`parseSurfaceId`, `requestAddressOf`, `REQUEST_PATHS`, `BLOCKS_PATH`, `requestDraftPath`/`draftPropertyOf` |
| JSON Pointer segments | `core/json-pointer.ts` | `pointer`/`unpointer` |
| Scripted answer files | `hitl/answer-script.ts` | what `fsm-process --answers` and the examples' `examples/answers.json` hold, `{ "answers": [ { request, value } \| { request, decline } ] }`, each step used once, an open request taking the first unused step that names it (key, address or surface id): `decodeAnswerScript`, `encodeAnswerScript`, `answerScriptPlayer` |
| Run lease file | `node/lease.ts` | `<run store>/locks/<run>.lease`: `leaseRunLock`, `readLease` |
| Git worktree links | `adapters/vcs/worktree-link.ts` | an alternative's `.git` file and its admin folder in the original's `.git/worktrees/`: `readWorktreeLink`, `writeWorktreeLink` |
| Alternative branches | `history/alternatives.ts` | `alternatives/<alt>`: `alternativeBranch` |
| Engine file (where a page finds its engine) | `adapters/wire/engine-file.ts` | `engine.json` beside a page, `{format: 1, connect}`, and `?engine=`: `ENGINE_FILE`, `encodeEngineFile`, `readEngineFile`, `locateEngine` |
| Connection channels | `adapters/wire/channels.ts` | `a2ui:<run>`, `api`, `explorer`, `debugger:run:<run>`, `debugger:process:<name>`: `channelName`, `parseChannel`, `channelMeta`, `channelNameOf`; webrun-rpc's mux envelopes as JSON text, bytes as `{"$bytes": base64}`: `encodeEnvelope`/`decodeEnvelope`, `openEnvelope`, `messageEnvelope`, `openedChannelOf`, `closedChannelOf`, `jsonCodec` |
| A2UI frames the engine reads or writes itself (a client's hello, a surface created or deleted) | `hitl/a2ui-frames.ts` | `decodeFrame`, `helloOf`/`encodeHello`, `surfaceChangeOf`, `withHelloClient` |
| Hibernating WebSocket attachments | `durable-object/attachment.ts` | `{ v: 1, actor, channels: [{ id, ch, clientId?, shown? }] }`: `newAttachment`, `encodeAttachment`/`decodeAttachment`, `writeAttachment`/`readAttachment`, `ATTACHMENT_VERSION` |
| Debug focus | `debug/sessions.ts` | an instance path or `process:<name>`: `processFocus`, `focusedProcess` |
| Debug state | `debug/debug-store.ts` | a run's Run control and Debug sessions beside it (`/debug/runs/<run>/`), never in its history: `debugStore` |
| Upload staging | `core/uploads.ts` | files uploaded for an open request before its answer moves them into the inputs, under `/uploads/<run>/`: `UPLOADS`, `Uploads` |
| Durable Object SQLite layout | `durable-object/sql-store.ts` | a run object's files in its SQLite storage (`fs_meta`, `fs_entries`, `fs_extents`): `sqlRunStore` |
| Agent CLI presets | `node/cli-agent/presets.ts` | the agent CLIs `cliAdapter` drives by name (`claude`, `codex`): `PRESETS` |
| Engine API calls | `adapters/wire/engine-api.ts` | the engine API's RPC names on the `api` channel (`fsm-process.api`, `fsm-process.api.watch`): `serveEngineApi`, `connectEngineApi` |
| Run repository branch | `adapters/vcs/default-branch.ts` | the branch a run repository's history is on and a run archive's `HEAD` names: `DEFAULT_BRANCH`, `DEFAULT_BRANCH_REF` |
| Statewalker A2UI frames the engine reads and writes (the profile and its frame codec are @statewalker/webrun-views') | `hitl/a2ui-frames.ts` | a client's `hello` and the surface a server frame creates or deletes, read and written outside the view objects' server and client, as text through webrun-views' frame codec (`frameText`, `parseFrameText`): `decodeFrame`, `helloOf`, `encodeHello`, `surfaceChangeOf`, `withHelloClient` |
| Process bundles | `definitions/bundle.ts` | a published bundle's stored files (`BUNDLE_FILES`: manifest, chart, module, surfaces): `bundleFiles`, `loadBundle`, `decodeBundleManifest`, `definitionHash` |
| File transfer frames | `adapters/wire/file-transfers.ts` | a transfer stream's frames (a length-prefixed JSON header, then the bytes): `serveFileTransfers`, `fileTransfersClient` |
| Agent CLI call contract (the MCP configuration, the outputs schema and the tools server's MCP messages) | `node/cli-agent/contract.ts`, `node/cli-agent/mcp.ts` | what a CLI agent call is handed (`encodeMcpConfig`, `encodeOutputsSchema`) and the MCP messages its tools server answers (`serveMcp`) |
| Run directory HTTP API | `durable-object/directory.ts` | the run directory object's routes and their JSON bodies: `RunDirectory`, `runDirectoryClient` |
| Run object calls | `durable-object/run-calls.ts` | the engine API between the run directory and the run objects (`POST …/<run>/api`, its answers and `watch`'s NDJSON lines): `serveRunCall`, `runObjectApi` |
| Run object HTTP API | `durable-object/run-object.ts` | a run object's routes and their JSON bodies: `RunObject` |
| Run git route (git protocol v2 upload-pack, statewalker-fsm#490) | `durable-object/run-git-route.ts`, `adapters/vcs/upload-pack.ts` | a run's repository over git's smart HTTP at `…/<run>/git/info/refs` and `…/<run>/git/git-upload-pack`: protocol v2 and upload-pack only, shallow fetches, the `blob:none` filter and objects by id, `run.restore` checked, the run's branch as `main`; an archived run's object refuses it (409 `ArchivedRunError`); a restart's point at `…/<run>/point?at=` (statewalker-fsm#491: `{"value": RestartPoint}`) and the run's LFS objects at `…/<run>/lfs` (statewalker-fsm#492: `{"value": [{oid, size}]}`): `RUN_GIT`, `RUN_GIT_PROTOCOL`, `runGitUrl`, `runGitPath`, `serveRunGit`, `RUN_POINT`, `serveRunPoint`, `fetchRestartPoint`, `RUN_LFS`, `fetchLfsList`, `RunVcs.uploadPack` |
| Shallow copy state (statewalker-fsm#491) | `adapters/vcs/partial-copy.ts` | a run repository copied shallowly from another object: git's `.git/shallow` (written by the fetch) and its promisor remote in `.git/config` (`[remote "original"]` `url` = the original's git route, `promisor = true`, `partialclonefilter`), so native git reads it as a shallow partial clone; a repository opened with it fetches what it lacks from the original (`VcsOptions.remoteFetch`): `writeCopyRemote`, `readCopyRemote`, `installCopyFetcher` |
| Dependents record | `durable-object/dependents-record.ts` | an original's incomplete alternatives in its object's store, one file per alternative (`/object/dependents/<alt>.json`, statewalker-fsm#493): `dependentsRecord`, `encodeDependent`, `decodeDependent` |
| Dependents routes | `durable-object/dependents.ts` | the begin and complete an alternative's object calls on its original (`PUT`/`DELETE …/<run>/dependents/<alt>`), the reads the original asks of an alternative's object before it refuses (`GET …/<alt>/reads/<original>`, statewalker-fsm#499), and the guard the archive holds: `dependentsGuard`, `serveDependents`, `dependentsClient`, `withDependent`, `serveReads`, `readsClient`, `readsOriginal` |

## The process format

A library holds one folder per process, `<Name>/`:

| File | What it is |
|---|---|
| `process.json` | the manifest: `name` (the folder's), integer `version`, `description`, `parameters` (a JSON Schema of `type: "object"`), optional `bundleFormat`, lower `limits` (`spawnsPerState`, `instancesPerRun`, `concurrency`, `exitTimeout`, and the step budget of its calls in milliseconds, `stepWallMs` and `stepCpuMs`, statewalker-fsm#190; each a positive integer) and `childIdWidth` (1–9, default 1: its children's id segments zero-padded to that width, `root.0001`, so they sort in creation order; a number past the width is written whole, `root.99` then `root.100`, statewalker-fsm#243) |
| `process.fsm.json` | the chart: states with `transitions`, `states`, `events`, `inputs`, `outputs`, `spawns`, `asks`, `after`, `at`, `timeout`, `commit` |
| `triggers/*.ts` | one trigger per leaf, a declaration (`observe`, `subscribe`) exported under the state's name |
| `handlers/<layer>/*.ts` | state handlers by layer, exports named after states |
| `exits/*.ts` | states' exit handlers, exports named after states |
| `cleanups/*.ts` | the process's cleanup kinds, exports named after kinds (never `removeFolder`, `removeFile`) |
| `scripted/*.ts` | scripted stand-ins, exports named after states |
| `prompts/<State>.md`, `prompts/_*.md` | prompts of states, and shared ones |
| `surfaces/<State>.json` | hand-written A2UI surfaces of a state's requests: `{ "<request id>": [components] }`, one with id `root` |
| `lib/` | the process's own code |

Other files (`examples/`, a `README.md`) are not part of the definition.

**Events** are objects, `{ "description": "…", "label"?, "source"?, "condition"? }`; a bare
sentence is shorthand for `{ "description": sentence }`. **Spawns**: a state lists the processes
it may spawn, `"spawns": ["Child", { "process": "Other", "parameters": { … } }]`; parameters
written in the chart are checked against the child's schema at build time.

**Parameters at start.** Every start, of a run (`engine.start`, and so the engine API, the CLI, the
explorer, the debugger and the Durable Object) or of a child (`ctx.spawn`), fills in the `default`
of each property of the process's `parameters` schema it does not give (inside given objects too),
then checks the parameters against the schema: a run's start is refused with a `ParametersError`
(`process`, `problems`: `parameters.who is required`), a spawn fails its step check. A required
property with a default counts as given. A process with no `parameters` takes any; a continuation
carries its run's variables over unchecked (statewalker-fsm#218, #309; `startParameters`).

**Asks**: a state declares the input requests it may ask, `"asks": { "<id>": { kind, message,
schema?, default?, addressee?, options?, other? } }` (rule H1). Kinds: `questions` (a `schema`),
`approval` (its schema is `{ decision: "approve" | "reject", comment? }`), `choice` (`options`,
strings or `{ value, label }`; `other: true` adds the value `other` with free text in `other`).
An answer schema is the subset Claude structured outputs and MCP elicitation accept: an object
of `string` (`enum`, `format` uri/email/date/date-time, `minLength`/`maxLength`), `number`,
`integer` (`minimum`/`maximum`) and `boolean` properties, with `title`, `description`,
`default` and `required`. The addressee is `{ kinds?: ["person" | "agent" | "autopilot"], roles? }`.
`files` (optional `maxFiles`, `maxSize` in bytes, `accept`: MIME types, `type/*` or `.ext`; its
answer is `{ files: [file reference…] }`) and `edit-document` (`path`, a file of the instance's own
data; it opens with that file's text, and its answer is `{ text }`).
A request may have a `deadline` (a duration from when
it is asked) and `onExpiry`: `expire` (the default) or `default` (answered with its default, which
it then needs).

**Run commits a chart asks for** (statewalker-fsm#381, rule R1): a run commits only now and then
(see **Run a process**, the history), so git holds the last version of a file per commit. A
declared file (in `inputs` or `outputs`) with `"commit": "on-write"` makes the next step of its
instance a run commit whenever the file changed (written with other text, or removed), so each of
its versions gets its own commit: `"outputs": { "files": [{ "path": "draft.md", "commit":
"on-write" }] }`. Declared by any state, it holds for the file wherever the instance writes it. A
state with `"commit": "on-exit"` makes the step that leaves it a run commit, covering everything it
changed (an agent state that edits several files). The requests of one step make one commit; an
instance's end is a run commit too when the chart asks for one there (an `on-exit` state left as
it ends, a marked file written by an exit handler).
Neither declared, nothing changes. A resumed run counts each marked file's first write as a change.

**Timers**: `"after": { "30m": "late" }` sends `late` 30 minutes after the state is entered;
`"at": { "order.dueAt": "due" }` sends `due` at the time held in the instance's variables at that
path (milliseconds or a date string; no value, no timer); a leaf's `"timeout": "5m"` sends
`timedOut`. Durations are amounts of `ms`, `s`, `m`, `h`, `d`
(`1h30m`). Their events must be declared by the state or an ancestor (rule T1); `timedOut` and
`cancel` are engine events, routed like `failed`.

Process code imports only its own files and `import type` from `@statewalker/fsm.process`.

## Build and load

```ts
import { buildLibrary, bundleFiles, loadBundle } from "@statewalker/fsm.process";
import { nodeBundler, readLibrary } from "@statewalker/fsm.process/node";

const { valid, issues, bundles } = await buildLibrary(await readLibrary("processes"), {
  bundler: nodeBundler(),
});
const bundle = await loadBundle(bundleFiles(bundles[0]), { hash: bundles[0].manifest.hash });
```

`buildLibrary` is portable: the bundler is a port (`esbuildBundler(api)` takes native esbuild or
`esbuild-wasm`). It validates the whole library and stops on any error (`buildRules` lists them):

| Rule | Checks |
|---|---|
| `fsm/<id>` | the 25 rules of `@statewalker/fsm-validator` |
| F1, F2 | the manifest and the chart are well formed |
| P1–P8 | every leaf has a trigger; only declared events are proposed; names match states; a leaf with a handler or prompt declares outputs; paths stay in the run folder; no engine or package imports (but the trigger helpers); no `node:` imports; triggers are declarations, not functions |
| P9–P11 | warnings: a stand-in reads only its state's declared inputs; a leaf declares only events its trigger can return (when every value it returns is a literal); a handler reads only variables its state declares |
| A1–A4 | an agent state with file outputs lists `Write` (warning); its trigger's variables are not its outputs (warning); a leaf's agent block has its prompt; one that can be visited again lists `Read` too (warning) |
| T1 | timers are well formed: `after` maps durations, `at` maps variable paths, to declared events; only a leaf has a `timeout`, a duration |
| R1 | a state's `commit` is `"on-exit"`, a declared file's `commit` is `"on-write"` |
| B1–B4 | spawned processes exist; parameters match the child's schema; no spawn cycles; the code bundles |

A **process bundle** is `process.json` (the manifest plus `bundleFormat`, `hash`, the SHA-256 of
every input file, `spawns` as `{ Name: hash }`, optional `provenance`), `process.fsm.json` (events normalized to
objects), `prompts/*.md` and `process.js`, one ES module exporting `triggers`, `handlers` by layer
and `scripted`. The **definition hash** is the SHA-256 of the canonical JSON of the manifest
(without `hash` and `provenance`), chart, prompts and module: it changes when any definition file
changes and not otherwise. The build bundles children first and pins each child's hash in its
parent's `spawns`, so a root's hash names the code of its whole **pinned closure**: a child's change
gives every ancestor a new hash. `loadBundle` checks only a known bundle format, that the chart parses
and that the hash matches.

## Run a process

```ts
import {
  createEngine, createHistory, filesRunStore, importLoader, manualClock, singleUserPolicy,
  webrunVcs,
} from "@statewalker/fsm.process";
import { MemFilesApi } from "@statewalker/webrun-files-mem";

const runStore = filesRunStore(new MemFilesApi()); // any FilesApi
const history = createHistory(runStore, { vcs: webrunVcs() });
const engine = createEngine({
  runStore,
  clock: manualClock(Date.now()),
  loader: importLoader(async (hash) => bundlesByHash.get(hash)),
  policy: singleUserPolicy(me),
  extensions: [history.extension],
});
const run = await engine.start({ process: hash, actor: me, parameters: { doc: "x" } });
const { status } = await run.finished; // "completed" | "failed"
for await (const entry of history.entries(run.id, "root")) console.log(entry);
```

**Ports.** The engine refuses to start without its four required ports: the **run store** (a
FilesApi, with an optional `append` that log chunks use when present), the **clock** (`now()`,
one `setAlarm(at)`), the **process loader** (a bundle by its definition hash: `importLoader`
imports its module through a `data:` URL) and the **access policy** (`can`, `hasRole`; standalone
use selects `singleUserPolicy()` explicitly). Portable adapters: `filesRunStore`, `manualClock`,
`importLoader`, `singleUserPolicy`.

**Core.** Entering a state starts a **visit**: every layer's handler named after the state runs.
A visit runs detached from the state machine (`@statewalker/fsm`'s `FsmProcess`), so a long
handler never blocks a commit. A handler returns nothing (a returned function fails the visit):
what a state's exit undoes is recorded, see **Exits**. Every proposal goes through the **gate**, which commits one at a time; `run.control` holds,
releases, steps and forces (a forced event records its actor). A proposal of a visit that has
ended, or a second one of the same visit, is dropped.

**Authoring rules.** All process code is idempotent: handlers make the data so, triggers only
observe, exits and cleanups run again harmlessly. What that means for each kind of code, how to
write forms, triggers, jobs and exits, and what replaces `await ctx.ask`, generator triggers,
`ctx.propose`, cleanup closures and `child.finished`: [docs/authoring.md](docs/authoring.md).

**Triggers** (statewalker-root#693) are declarations that observe the data they name, never
functions that run on:

```ts
import { observe, subscribe, watchFolder } from "@statewalker/fsm.process/triggers";
export const Review = observe({ watch: ["form:ok", "clock"] }, (d) => {
  const ok = d.get("form:ok") as { status: string; answer?: { value: { decision: string } } };
  if (ok?.status === "answered") return { event: ok.answer!.value.decision, assign: { reviewed: true } };
  return d.reached((d.get("state:enteredAt") as number) + 86_400_000) ? "expired" : undefined;
});
export const Inbox = watchFolder("/inbox", { added: "received" });
```

- An **observation** (`observe({ watch }, view => event | Proposal | undefined)`) is synchronous
  and pure: it says what the data is now. A **subscription** (`subscribe({ watch }, { init, on })`)
  keeps a cursor, `seen`, which belongs to the visit: `on(view, seen)` returns an event (or none)
  and the next cursor, so a change made while the run was unloaded is seen after the reload.
- The view reads only what `watch` declares (a read outside it throws, and the visit fails its
  `error` check): `var:<name>[.<path>]`, `file:/<path>` (text), `shared:/<path>` (content),
  `form:<id>` (the visit's request envelope, or `{ actions }` of a view), `child:<instance>`
  (`{ instance, process, status, event? }`), `children:<state>` (the children of the instance's
  latest visit of `<state>` counted by status: `{ total, waiting, running, completed, failed,
  cancelled, terminated }`, kept by the engine as they change; a join reads it in constant time,
  however many children: `d.get("children:Spread").completed === d.get("var:width")`; the shape
  is `core/children-summary.ts`'s), the folder patterns `file:/<folder>/*` and
  `shared:/<folder>/*` (`d.list(folder)`: names only), the kind patterns `var:*`, `form:*`,
  `child:*` (keys with values), and `clock` (`d.now()`, `d.reached(t)`). `state:enteredAt`,
  `state:visit` and `state:key` are always readable. Keys and their matching rule are
  `definitions/data-keys.ts`'s.
- `Proposal.assign` sets variables in the commit of its transition (not when a step check refuses
  the event); they count as changed for the outputs check.
- **Armed** at the leaf's entry: the step that entered it stores its record (and a subscription's
  first cursor, from the data as the visit found it). **Evaluated** once the visit's handlers
  finished; then, by dependency, after every write the engine makes (variables, files, shared data
  for every instance of the run, state data, children's starts and ends) to the keys it watches,
  and on `run.notify(keys, { instance })`, for writes from outside the engine: on the next turn
  of the event loop, once for every change made until then, so a join over thousands of children
  is not evaluated on each child's change (statewalker-fsm#272); at its wake-up times; and every
  armed trigger once on load. On workerd an evaluation is one plain call into the
  process's isolate.
- The helpers module is served by the bundler from the engine's own source; plain
  `{ watch, observe }` and `{ watch, init, on }` objects are triggers too. A trigger exported as a
  function is a build error (P8).

**Step checks** are always on. A leaf's required inputs must exist on entry; at commit, the event
must be declared by the leaf or an ancestor and lead somewhere, and every declared output (not
`required: false`) must have changed during the state's first visit in the instance; a later visit
(a loop repeating, maybe on unchanged data) must only leave it present. A variable the trigger's
proposal assigns counts as produced, equal to its old value or not. An output that several states
declare, or that only some exits write, is `required: false`. A handler or trigger that throws
fails too.
A failed check commits the engine event `failed` with facts `{ check, message, proposed? }`; the
chart routes it like any event (`["*", "failed", "Failed"]`). An instance that ends on `failed`
ends `failed`. The engine's events (`failed`, `childFailed`, `timedOut`, `cancel`: `ENGINE_EVENTS`
in `definitions`) need no declaration: the build declares them on the chart's root for
fsm-validator, so routing them raises no `fsm/M2`.

**State context** (`StateContext`, a handler's): `state` (key, path, description, outcome,
inputs, outputs, events), `visit`, `files` (the instance's own files, with `removeFolder`),
`variables`, `item`, `shared`, `spawn`, `show`, `ask`, `action`, `onExit`, `log`, `now`. It never
exposes the run or the engine. It has no signal.

**Exits** (statewalker-root#695). A visit records what its state's exit undoes with
`ctx.onExit(key, kind, params)`: a **cleanup**, stored in the instance's snapshot (`cleanups`,
core's `exit-records.ts`) and logged as a `cleanup` entry, so it runs even after the run was
unloaded and reloaded. The built-in kinds are `removeFolder` and `removeFile` (`params.path`, in
the instance's files; a folder is removed file by file); a process adds its own kinds as the
exports of `cleanups/`, `(params, ctx) => void`. When the state exits, its **exit handler** runs
first (the export of `exits/` named after the state, given the exit context: `state`, `visit`,
`files`, `variables`, `item`, `shared`, `log`, `now`), then its visit's cleanups, newest first;
each is marked `done` (another `cleanup` entry) once it ran, and never runs again. A failing exit
handler is logged (`an exit handler failed`). A cleanup that throws (or names no kind) is logged (`a
cleanup failed`) and is **not** done: it stays pending, its `attempts` and last `error` recorded,
and is tried again after the next step, on the next load, and at the latest when its instance
ends, `MAX_CLEANUP_ATTEMPTS` (3) times in all. After the last attempt it is `failed`: it stays in
the snapshot, also after the end, and the explorer shows it on its instance (`failedCleanups`).
The other cleanups still run, and the run still ends.
**Deadline** (statewalker-fsm#150): each exit handler call and each cleanup attempt has
`exitTimeout` milliseconds (60 s by default, `DEFAULT_EXIT_TIMEOUT`; the host sets it with
`createEngine({ limits: { exitTimeout } })`, and a process's manifest may lower it with
`limits.exitTimeout`). One that misses it goes on in the background, ignored (its writes reject):
an exit handler's miss is logged (`an exit handler missed its deadline`), a cleanup's is a failed
attempt under the rule above (its `error`: `the cleanup <key> missed its deadline of <ms> ms`). So
an exit, a cancel and a terminate (the grace period's too) always end: at most one deadline per
exit handler and `MAX_CLEANUP_ATTEMPTS` per cleanup.
Recording the same key again replaces the cleanup, so a handler that runs again records it once.
Exit handlers and cleanup kinds must be idempotent: a run reloaded in the middle of one runs it
again.

**A transition in two phases.** A commit whose exits have work (an exit handler, or cleanups to
run) stores its **transition** before its first exit: `{ event, source, facts?, actor?, from, ops,
done }`, its exits and entries (`ops`, worked out on a scratch machine of the chart) and the exits
done so far. Each exit moves it on. The snapshot holds it as `transition`, and its `machine.path`
is then the path between the exits; a history `transition` entry carries it, whole, with a working
checkpoint, before the first exit and after each one, and the step clears it. A run reloaded in
the middle finishes the stored transition first: the machine is restored where it began and the
event dispatched again, the states already exited having no visit, so only the exit work not done
yet runs; then the step is recorded as it would have been. A commit without exit work stores
nothing: a run stopped before its step proposes it again. An unhandled cancel and a terminate
**unwind** the same way, every active state, leaf first (`end`: `cancelled` or `terminated`). A
debugger's move (`run.control.move`) is stored the same way (`source: "moved"`, event `""`; its
target is `moveTarget`: `from` without its exits, then its entries): a run reloaded during its
exits finishes it at the target, and the step `moved` is recorded once.

**Event bus.** `engine.bus` (typed `EngineEvents`: `instance.started`, `step`, `data.written`,
`instance.ended`, `run.committed`, `proposal.dropped`, `log`, `state.data`, `state.data.removed`, `instance.cancel`, `run.terminated`, `cleanup`, `transition`) is the only extension point besides layers. `emit` awaits every
listener, so the history is written before the run moves on.

**Timers** are observations of the clock: a timer `{ id, armingState, fireAt, event }` is the
time at which `reached(t)` turns true for data the engine holds anyway (a visit's entry time for
`after` and `timeout`, a variable for `at`, which follows it when it changes, an open request's
deadline, a cancel's `graceUntil`, a trigger's wake-up times). They are recomputed whenever that
data changes and never stored. The engine arms the clock's one alarm (`setAlarm`) for the earliest
`fireAt` of every live run. A due timer's firing is a proposal of its state's visit through the
gate (held while the run is paused) and commits as a step with source `timer` and facts
`{ timer, fireAt, firedAt }`; until it commits it is recomputed as due, so a run stopped in
between fires it again. An event no transition takes is a failed step check
(`events`; for a timeout, `timeout`). A proposal a visit makes after its timeout's `fireAt`, before
the alarm could fire (its code blocked the thread), fires the timeout first: the proposal is
dropped, as one made after the alarm is. A bad `at` value fails the visit (`check: "timer"`). Overdue
timers fire at once when a run is resumed, in `fireAt` order: late, never skipped. A request's
deadline is a timer of its state (`<state>/ask/<id>`): it expires the request (status `expired`;
the ask rejects with `RequestExpiredError`) or answers it with its default, `answeredBy:
"deadline"`. An answer in time ends it.

**Cancel and Terminate.** `run.cancel({ actor, grace? })` (`run.cancel`) ends a run gracefully:
every instance, the deepest first, receives `cancel`. A chart that handles it (a transition takes
`cancel`, innermost state first) goes on, for example to a compensation state; otherwise the
instance's children are cancelled first, then its open requests are withdrawn (their asks reject
with `RequestWithdrawnError`), its timers dropped, and its active states exit innermost first
(their exits run). Cancelled instances end `cancelled` (unless they fail). A cancel not finished within
`grace` (the host's `cancelGrace`, 60 s by default; a `cancel` timer of the root) becomes a
terminate. `run.terminate({ actor })` (`run.terminate`) stops every instance's commits at once and
unwinds it like a `finally`: every active state exits, leaf first, running its exit handler and
cleanups, and the run ends `terminated`. Every instance's unwinding is stored before any runs, so a
terminate stopped in the middle goes on after a reload. Terminate does not wait for a commit under
way: its remaining exits find their visits gone. A spawning state's exit cancels its unfinished
children (waiting ones end `cancelled` without starting); a child running when its parent's exit
cancelled it unwinds on its own, its unwinding stored in its own record, and a run reloaded before
the child unwound cancels it again (its spawning visit has ended). Code of a visit that has
exited (but for its exit handler and cleanups) writes nothing more: `files` and `shared` writes reject. A resumed
run goes on with a cancel it had not finished.

**Recorded jobs.** `ctx.job(key, { kind, input, idempotent?, dedupe?, recovery? })` asks for an
effect (a notification, an HTTP call, an agent call) that the host's executor for `kind` runs
(`createEngine({ jobs: { [kind]: executor } })`, the `JobExecutor` port). It returns at once what
is recorded, `{ status: "pending" | "done" | "failed" | "blocked" | "cancelled", outcome?, error? }`,
and a trigger observes it as `job:<key>` (or every job as `job:*`). A job is identified by its key
and the digest of its kind and input: a handler that runs again (a reload, a replay) gets the same
job back and starts nothing; a new input under the key supersedes it (the old one is aborted, its
late outcome dropped). Its record, `instances/<instance>/jobs/<key>.json` (`core/job-records.ts`), is
written `started` before the effect begins; found started after a crash, the job's recovery policy
decides: `retry` (the default of `idempotent` or `dedupe` jobs; a dedupe job's `dedupeKey` stays the
same), `probe` (the executor checks whether the effect happened), `fail` (the default otherwise) or
`ask` (`blocked` until `jobs.decide(key, "retry" | "fail")`). An executor may return `DEFERRED` and
deliver the outcome later (`complete(key, digest, outcome)`). The exit of the visit that requested
a pending job cancels it: the executor's signal aborts and a late outcome is dropped; a later visit
requesting it again starts it again. History commits job records with the run.

**Sub-processes.** `ctx.spawn(key, { process, parameters?, item? })` is a recorded job of kind
`spawn` under a key the author sets: it starts a child instance of a process the state's process
declares in `spawns`, once per key and request however often the handler runs, and returns the
job (pending until the child ends, then done with `{ instance, process, status, event }`). The
child's id is recorded in the job before the child is created, so a crash between the two creates
that child on resume, never a second one (its recovery is `probe`). A trigger observes the job as
`job:<key>`, the children as `child:*`, or their counts by status as `children:<state>` (the join
to prefer: it reads one value per evaluation, where `child:*` hands every child). A run loads its pinned closure at start (and at resume),
walking `spawns` from the root's hash, and loads no other bundle. Parameters are checked against
the child's manifest; they and the item become the child's initial variables (`ctx.item` too).
Child instance paths are the parent's, a dot and a number: `root.1`, `root.1.2`. Limits:
`createEngine({ limits: { spawnsPerState, instancesPerRun, concurrency } })` (and `exitTimeout`,
the exits' deadline, under **Exits**), by default 1,000
children per spawning visit, 10,000 instances per run (the root counts) and 16 children of a visit
running at once; the others wait their turn in spawn order. The spawning process's manifest may
lower the first and the last, the root's the second; never raise them. A spawn past a limit, of an
undeclared name or with bad parameters is a failed step check (`check: "spawn"`) and throws. A
failed child proposes `childFailed` (facts `{ check: "child", child, process, event }`) in the
visit that spawned it; unrouted by the parent's chart, it commits as `failed`. A spawning visit
that exits before its child is created cancels the spawn: no child is created.

**Shared data.** `ctx.shared` reads and writes the run's shared files: `read(path)` gives
`{ content, version }`; `write(path, content, { version })` writes only if the file is still at
`version` (absent: if it does not exist) and returns the new version, else rejects with a
`SharedWriteError` of code `stale`. Writes are serialized; the first on a version wins. A version
is the stamp of the history entry that wrote the file. A child writes only its own folder and the
shared data, never its parent's files.

**History.** `createHistory(runStore, { vcs }).extension` writes each instance's entries, stamped
(`20261210T081608123Z-000000`: the UTC time and a counter, unique and ordered across the run), as
JSONL to log chunks, appending each at once: `start` (a child's, when it is spawned, with its
`parent` `{ instance, state, visit }` and `item`); a `step` per committed event (step 0 enters
the first states; each step lists the states it entered with their visit numbers); a `write` per
file written or removed (its text inline; `shared: true` for the run's shared data); `outputs`
when a leaf visit with declared outputs starts, before its handlers run: `{ state, visit, entry }`,
the SHA-256 of each declared output (`file:<path>`, `variable:<name>` of its JSON; `null` when
absent; for an output pattern, `file:<pattern>` is the SHA-256 of the lines `<path>\n<sha256>\n` of
its matching files sorted by path, `null` when none matches), so a resumed visit checks its outputs against its first start; `end`. Steps and writes carry the variables changed
since the instance's previous entry. A state's visit starts only once the step that entered it is
recorded, so its writes always follow that step (and its checkpoint is written). A chunk closes
at a run commit, 1 MiB or 10,000 entries. An entry other than `start` and `end` carries `triggers`, the instance's whole
list of trigger records (`core/trigger-records.ts`: `{ state, visit, enteredAt, armed?, seen?,
delivered? }` per active visit), when it changed since the instance's previous entry (`[]` once
none is left). `close` records a request expired or withdrawn; `cancel` a cancel an instance
received (`actor`, `at`, `handled`, and on the root `graceUntil`);
`terminate` (on the root) a run terminated (`reason`: `requested` or `grace`). An `answer` given by
a deadline has `actor: "deadline"`. `end` statuses: `completed`, `failed`, `cancelled`,
`terminated`. A `cancel` or `terminate` entry makes a run commit. `entries(run, instance, since?, { follow, signal })` reads across chunks, continues right
after `since`, and follows a live instance until its `end` entry.

**Run repository** (layout 2, `core/layout.ts`; statewalker-fsm#243). Files store no id their
folder already gives: log lines have no `instance` (and a `start`'s `parent` none), snapshots have
no `instance` (and their `parent` none), a spawn's job record (version 2) stores its child's
segment as `child`, and a hashed folder's `instance.id` holds its parent's folder name and its own
segment. The owners' decoders rebuild the full ids. Layout 1 stored them whole; its files still
read, line by line and file by file, and a layout 1 run resumes as it is: its resume moves
`run.json` to layout 2 before anything else is written (an engine of layout 1 refuses it from then on).

```
/runs/<run>/                    a git repository, written only through webrun-vcs
  run.json                      { layout, run, process, hash, pinned, owner, status, startedAt, endedAt?, stamp, shared? }
  instances/<instance>/         `root` for the root instance, `root.1` (`root.0001` with `childIdWidth`) for its first child; an
                                instance path over 254 characters (nested past about 126 levels)
                                names its folder `~<40 hex of its SHA-256>` instead
    instance.id                 only in such a hashed folder: `<parent's folder name>/<segment>` (layout 1: the instance path; statewalker-fsm#216)
    log/<first stamp>.jsonl
    snapshot.json               { process, hash, stamp, step, status, machine: { path, event? }, visits, variables, parent?, item?, stateData?, triggers?, cancel?, outputs? }
                                (working copy: the last checkpoint; committed copy: the last run commit)
    data/…                      the instance's own files
  shared/…                      the run's shared data; run.json's `shared` holds each file's version
/index/runs/<run>.json          the run index: one small file per run
```

**Checkpoints and commits** (statewalker-root#687, decisions 13 to 16). Every leaf entry (each
`step`) is a **working checkpoint** (`history/checkpoint.ts`): the log append, then the working
`snapshot.json` of each instance with entries since the last checkpoint, then `run.json` when a
field other than its `stamp` changed (its status, shared versions, pinned closure, …;
statewalker-fsm#265: rewritten at every step with its `pinned` closure, it made write traffic grow
as the square of a run's depth), in the run folder, uncommitted. Its `stamp` may then be older
than the checkpoint's; readers fold in the log after the older of it and each snapshot's stamp. The visits the step entered start once it is written. The log stays the
truth: a reader folds in the log after each snapshot's stamp, and a checkpoint that does not read
(a torn write) is ignored. No fsync: a process crash loses nothing, a power loss can lose the last
steps.

A **run commit** (git) happens only at start, at the next leaf entry once the log timeout
(`logTimeout`, 60 s) has passed, at each instance's end, at a cancel, a terminate and an edit,
where a committed file is referenced (a file block shown, a files answer), and at a step (or an
end) the chart asks one for (`commit` in the chart: a file declared `on-write` changed, a state
declared `on-exit` was left; the step event's `commit`, not logged). Asks and other data writes do
not commit. It writes a checkpoint of the instances changed since the last commit, takes it with
the chunks and files written since, closes those chunks and rewrites the run's index entry.
`adapters/vcs` (`webrunVcs()`) writes it through webrun-vcs's History API: only the trees on
changed paths are rewritten; no index or worktree is written. Its message starts with the last
stamp it covers. Native `git fsck --strict` accepts it. Run repositories keep no reflog
(`webrunVcs({ reflog: false })`: the Node host, the run object and the conformance setup): a
FilesApi has no append, so each reflog line rewrote the whole reflog.

A run's commits leave **loose objects**, one stored file each (a SQLite row on a Durable Object).
The history **repacks** the run repository (statewalker-fsm#414; `repack` of `createHistory`'s
options, `false` for never): every `REPACK_EVERY` commits (1,000) while it runs, once a batch's
worth of objects is loose (`objects`, 25,000: those its commits stored, counted as they are, and
those a run it reopens held, listed once), and at the commit of its end (once no instance of it
runs) when `atEnd` objects are loose (1,000: a short run's few stay loose, cheaper than packing
them), so an archived run's bundle reuses stored pack entries. A repack lists the loose objects, and
reads the loose commits and the loose trees below them for each object's path (never the history
before: its cost grows with the commits since the last repack, not with the run). It streams them
through webrun-vcs's `writePack` into the pack set's `install` (no pack held in memory), its delta
search between the versions of a path as a bundle's, under the memory profile's delta limits;
existing packs stay. Their loose copies are removed once the pack is installed, and a reader whose
lookup then finds nothing rescans its packs and looks again (`adapters/vcs/open-packs.ts`). One
repack packs at most `REPACK_MAX_OBJECTS` (25,000: one slice's), admitted first by `repack.pace` at
the commits since the last repack, at least one per 25 objects (`repackCost`); more are packed by
the repacks after it (a repository loose from before this; one with more than four batches loose is
packed in batches without paths at first). It is part of the commit that makes it due, so a run's
`finished` still means its history writes no more; one that fails leaves the commit standing, is
told to `repack.onError` (`console.error` by default), and the next comes `every` commits later or
at the run's end. Measured
(`test/scale/repack.scale.test.ts`, 1,000 commits of 20 random 1 KiB files, the worst case):
at most 75% of the CPU the commits took (9.3-10.2 s against 13.4-14.5 s on one machine,
13.3-14.3 s against 18.4-21.2 s on a slower one), the same after a longer history, 9.6-12.2 MB
retained at its peak. A run's bundle is as large from its packs as from its loose objects (316.6
KB against 314.2 KB for 300 commits of JSON files repacked every 100). A long run keeps one pack per
repack: they are not folded together.

The **run index entry** follows the checkpoint: rewritten at each run commit and whenever the run
starts or stops waiting for an answer (an open request), not at every step; its `stamp` is the
last checkpoint's, its `commit` the last run commit. `history.record(run)` reads the working
`run.json` (the last checkpoint but for its `stamp`, which may be older; `restore` gives the last). Measured per step at 1000 leaf entries (`test/checkpoint/`,
`BENCH=1`; a loop that writes files, and an expense run that asks at every leaf):

| Runtime | Loop | Expense | Written per step |
|---|---|---|---|
| Node (`nodeRunStore`) | 2.2–3.3 ms | 3.5–3.9 ms | 1.2 KB, 2.5 KB |
| Durable Object SQLite | 1.3–1.4 ms | 1.7–1.8 ms | 1.2 KB, 2.5 KB |
| OPFS (a browser Worker) | 16.2 ms | 24.2 ms | 1.2 KB, 2.5 KB |

**Restore and resume.** `history.restore(run, at?)` gives the run at any stamp: the last commit at
or before it, plus the logged entries after it folded in (writes, variables, steps, end; children
started since the commit from their `start` entries; shared writes of every instance in stamp
order). Without `at` it prefers the working checkpoint: each instance's working snapshot (else its
head commit's, else its `start` entry) with the log after it, and the files of the run folder. `readShared(path)` and `shared` give the shared data and its versions at the stamp. A child
waiting its turn is restored `running` with an empty path, and resumes waiting. Replay
never runs process code, so recorded values (the time, random numbers, later agent outputs and
answers) come back as they were. `history.resume(run)` continues a stopped run where its history
ends: the engine rebuilds each instance from its snapshot and restarts the visits of its active
states (their handlers run again, as the same visit). It rebuilds from the run folder what the
history that wrote the run kept in memory: the chunks, files and snapshots written since the head
commit, which its next run commit takes. A run reloaded at any leaf entry continues identically
(the conformance suite's `checkpoint:` scenarios, on Node, workerd and OPFS; `checkIdentical` is
exported for a host's own processes). `history.settled(run)` resolves once the run tree rests on
the engine: every instance has ended or waits (its turn, an open request or offered action, a
timer, a running child, a held proposal) and the run's last checkpoint is written (its last
commit, once every instance ended); code still working outside the engine, or a leaf waiting only
for a forced event, never rests. A run repository of an unknown layout is
refused (`UnknownLayoutError`). `history.runs({ status?, pinned?, owner? })` lists runs from the
run index.

## Step budgets

A call of process code (a handler, a trigger's evaluation, an exit handler, a cleanup attempt, a
migration step) has a **step budget**: wall time and CPU time (statewalker-fsm#115). Only a loader
that runs the code in another isolate or thread can stop it, since code in the engine's own
isolate blocks the engine's timers too. So the budget is an option of the **isolating loaders**,
and `importLoader` (in-isolate) enforces none:

| Runtime | Loader | Wall | CPU |
|---|---|---|---|
| Node | `workerThreadLoader({ source, budget?, poolSize?, idleMs? })` (`/node`) | yes | yes (`worker.cpuUsage()`, sampled every 5 ms) |
| Browser | `webWorkerLoader({ source, budget?, poolSize?, idleMs? })` | yes (Chromium stops a loop that never yields about 2 s after the call is rejected) | **no**: refused |
| workerd on Cloudflare | `workerLoaderProcessLoader({ …, budget, runtimeLimits: true })` (`/durable-object`) | race (the worker is left behind) | the loaded worker's `limits.cpuMs` (unverified on production) |
| workerd locally (Miniflare) | `workerLoaderProcessLoader({ …, budget })` | **no**: refused | **no**: refused (the open-source server ignores `limits`; a spinning worker blocks the whole process) |

`budget` is `{ wallMs?, cpuMs? }`; what it leaves out is `DEFAULT_STEP_BUDGET`
(`{ wallMs: 30_000, cpuMs: 2_000 }`, in `core/budgets.ts`). A runtime that cannot enforce a
resource the host asks for throws `StepBudgetUnsupportedError` instead of ignoring it. The loader
states what it enforces in `loader.budget`. A process's manifest may lower the budget of its own
calls, never raise it: `limits.stepWallMs` and `limits.stepCpuMs` (statewalker-fsm#190), each a
whole number of milliseconds, read through `manifestLimits` and resolved by `lowerStepBudget` (`core/budgets.ts`): the lower of the host's and
the process's applies. A resource the host's loader does not enforce (CPU in the browser, any on
local workerd) stays unenforced: the process is not refused for asking it. The worker loaders keep a pool of workers per bundle
(`poolSize`, 4 by default; a worker idle for `idleMs`, 10 s by default, is terminated),
each running one call at a time, so a worker's CPU time during a call is that call's own. Time a
call spends awaiting the engine (its context's files, its shared data) or a timer costs no CPU. A
call that exceeds its budget is stopped (its worker is terminated) and rejects with a
`StepBudgetError`. In the worker-thread and Web Worker loaders, loading a bundle in a new worker
(starting it, its module's top-level code) is bounded by the larger of the calls' wall budget and
`LOAD_WALL_FLOOR_MS` (10 s): a cold worker on a busy machine is the runtime's time, not the process
code's. The Worker Loader's isolate loads inside its first call, under that call's budget. A
handler that only waits in its steps (`ctx.step`) rests (statewalker-fsm#474). Its wall budget runs
on through a rest. A rest that ends within the budget (a retry's delay, a short sleep) keeps the
call and its worker. A call still resting when the budget runs out is not failed: it ends, with its
worker where the runtime can stop one, so nothing the code does beside a step wait it did not await
goes on, and its place in the pool is free (statewalker-fsm#482). The handler runs again once a
wait wakes, its steps replayed from the journal. Each stretch of work after a wake has the whole
budget again, and CPU is counted through a rest. The rule is in `core/call-rests.ts`. A call over
its budget, by kind:

- a handler or a trigger: its visit fails the `budget` step check. The `failed` step's facts are
  `{ check: "budget", message, budget: { call, state, resource, limitMs } }` (`readBudgetRecord`),
  which hold the limit, never the time measured, so a reload records the same step;
- an exit handler or a cleanup attempt: the attempt fails, as one that missed `exitTimeout`.

A host's tests give the conformance suite its isolating loader as `ScenarioHost.budgetLoader`.
The `budgets:` scenarios check that a CPU-bound handler and trigger are stopped (by CPU and by wall
time), that code waiting past its CPU budget is not stopped, that a process's manifest lowers its
budget and never raises it, and, on a runtime that refuses a budget, that the refusal is explicit.

## Scale harness and sweeps

The scale harness (`@statewalker/fsm.process/conformance`, statewalker-root#771) runs one
scenario with knobs and measures what it cost. Sizes and targets live in `core/budgets.ts`, and
nowhere else.

```ts
import { runShape, sweepReport } from "@statewalker/fsm.process/conformance";

const m = await runShape(
  { bundler, runStore: () => store, cpuTime, memory }, // a ScenarioHost, plus `memory()`
  { width: 10, depth: 2, waiting: 5, runs: 3, entries: 1_000, files: 100, fileBytes: 1024 },
);
// m: instances, entries, wallMs, cpuMs, peakBytes, reloadMs, firstPageMs, phasesMs, work
```

- **`ScaleShape`** (`core/budgets.ts`) has these knobs:
  - `width`: children per instance;
  - `depth`: levels below the root, so a chain has width 1 and a tree has width^depth leaves;
  - `entries`: history entries per run;
  - `runs`: runs started at once on one engine;
  - `waiting`: leaves waiting on an open request, answered after another engine reloads the runs;
  - `files` and `fileBytes`: the files each run writes.

  `BASE_SHAPE` is one run with its root alone. `runShape` takes a partial shape over it.
- **`runShape`** checks what must hold at any size: every instance completes, the waiting leaves
  wait and get answered, and each history holds its entries. It throws a `ConformanceError`
  otherwise. Its library is `shapeLibrary(depth)`, which has one process per level (a build refuses
  spawn cycles); width, waiting and files are run parameters. `shapeLimits(shape)` raises
  `EngineLimits` to what the shape needs.
- **`growth(points)`** gives the exponent k of cost ∝ size^k between neighbouring points.
  `LINEAR_EXPONENT` is the highest exponent still called linear. `sweepWork` names the work costs a
  sweep follows.
- **`sweepReport(dimension, sweep, points)`** gives a dimension's markdown table, how each cost
  grows, and what fails first. `encodePointResult` and `decodePointResult` write and read the one
  line a point's process prints.

**On demand only:**
- `pnpm scale:sweep [dimension…] [--ci] [--timeout=<s>] [--heap=<MiB>] [--out=<dir>]` runs
  `SCALE_SWEEPS`: width, depth, tree, length, runs, waiting, files and data, on Node, 10× past the
  targets of `SCALE_TARGETS`.
  - Each point runs in its own `node` process (`test/scale/sweep/`), so its memory and CPU are its
    own.
  - A point that runs out of memory or time is reported, and its dimension stops there.
  - Tables and measures go to `tmp/scale-sweep/`. `--ci` runs the small sizes instead.
- `pnpm test:scale` runs the full scale scenario against `SCALE_BUDGETS`.

**In CI:** each scale test fits about `CI_TEST_WALL_MS` (2 s).
- The scale scenarios run at `CI_SCALE` on every host.
- `test/scale-ci.test.ts` checks the scenario's work at that size.
- `test/scale-sweeps-ci.test.ts` runs each dimension of `CI_SCALE_SWEEPS` at two sizes, checks that
  they are correct, and checks that their work grows no faster than linearly.

## Ask a person

A state's handlers get three calls on its **state data**, kept per visit in the instance's
snapshot (`stateData`, owned by `core/forms.ts`) and removed when the state exits. None of them
waits for a person (statewalker-root#694): a handler opens a form and returns; the visit's trigger
observes the answer (`form:<id>`, or `form:<view>` for actions) and binds it to variables with
`Proposal.assign`, in the step it commits.

- `ctx.show(key, content)`: content (Markdown, a block or blocks) shown under `key`;
- `ctx.form(id, { message?, default?, display?, to? })`: opens the form the state declares as
  `asks[id]`, or returns the one this visit opened before, as it is now: its envelope, with
  `status` and, once answered, `answer`, `answeredBy` and `answeredAt`. Overrides apply when it
  opens. Opening an undeclared id fails the visit (`check: "ask"`). An edit-document opens with its
  document's text as its default, and file blocks of its display get their references, both before
  its opening is published (the envelope the first call returns may not carry them yet). `to`
  addresses the form to one actor, typically an earlier form's `answeredBy` that a trigger bound to
  a variable (statewalker-fsm#433): the envelope's addressee gets `actors: [{ kind, id }]`, and only
  that actor may answer, and only while it still passes the ask's `kinds` and `roles`. It narrows,
  never widens. When the actor has left the role, nobody can answer: the form waits for its
  deadline or its withdrawal (an operator can still answer for someone with `by`), and the run's
  log says so when the form opens. Give such forms a `deadline`. A `to` that is not an actor
  (`"deadline"`, `undefined` given explicitly) or of a kind the ask does not take fails the visit;
- `ctx.action(name, { label?, on? })`: offers an action on the view `on` (default `actions`) and
  returns it, `{ label, run? }`, with its first run `{ input, actor, at }` once a person ran it;
  later runs are refused `disabled`.

```ts
export function Review(ctx) {
  ctx.form("ok", { message: `Approve ${ctx.variables.expense.title}?` });
}
// triggers/review.ts
export const Review = observe({ watch: ["form:ok"] }, (d) => {
  const ok = d.get("form:ok");
  if (ok?.status === "answered") return { event: ok.answer.value.decision, assign: { by: ok.answeredBy.id } };
  if (ok?.status === "declined" || ok?.status === "expired") return "declined";
});
```

A **draft** is what a person filled in so far: `{ value, reason? }` in the request's record
(`draft`), the inputs as the request surface's draft fields hold them (`/draft/<property>`) and a
decline's reason. The state views keep every draft write a subscriber makes, and serve a restored
form with its drafts, so a half-filled form survives an unload until it is submitted; it is
dropped when the form closes. A **deadline** is a clock observation: when it passes, the open form
expires, or is answered with its default (`onExpiry: "default"`, `answeredBy: "deadline"`), and
its trigger observes that.

The **envelope** of a request: `id, kind, message, schema, default?, options?, other?, display?,
addressee?, deadline?, onExpiry?, status` (`open`, `answered`, `declined`, `expired`,
`withdrawn`), `answer` (the accepted answer write), `answeredBy` (the actor, or `deadline`), `answeredAt` (the engine's clock).

`engine.data(run)` gives a live run's state data and the acts on it: `list()`, `answer(address,
write, actor)`, `draft(address, { value, reason? }, actor)`, `run(address, action, input, actor)`,
`mayAnswer(address, actor)`; an address is `{ instance, state, key }`. Answering, keeping a draft
and running an action are data writes: written to the form record, recorded by the history, then
(answers and runs) the triggers they woke are evaluated and their proposals commit before the call
resolves (unless the gate holds them). An answer or a draft needs `run.answer` and the addressee
(the actor's kind among its kinds; one of its roles by `hasRole`), else `not-writable`; it is
refused `gone` (no such request, or its state exited), `stale` (no longer open: the first answer
written wins), `invalid` (it does not fit the schema; a draft naming properties the schema does
not have). The history records `show`, `request`, `answer`, `draft`, `close` and `action`
entries, answers, drafts and action runs with their actor; restore folds them, and opening or
answering a request rewrites the run index entry (the run starts or stops waiting for someone); it
makes no commit.

**Display blocks**: `{ kind: "markdown", text }`, `{ kind: "progress", value?, label? }` (a value
from 0 to 1, absent when not known), `{ kind: "file", path | uri, label? }` and `{ kind:
"citation", title, quote?, url? }` (an http(s) URL or a run URI). A bad block makes `ctx.show`
throw. The engine fills in a file block's `file` reference when it publishes it, and the history
commits the file first: uncommitted files cannot be shown.

**Files.** A file is named by a **run URI**, `run:<instance>/data/<path>` (its own files),
`run:<instance>/inputs/<request id>/<name>` (uploaded inputs) or `run:shared/<path>`, read as the
run folder holds it (the last checkpoint, or a later write), or with `?at=<stamp>` as it was at
that history entry. Nothing else of the run or outside it can be named. Surfaces, answers and blocks hold **file references** `{ uri, name,
size, type, hash }` (`hash`: SHA-256, hex), never bytes.
- `engine.uploadFile({ run, address, field, name, type, size }, bytes, actor)` stages an upload
  for an open files request under `/uploads/<run>/` (outside the run repository): checked as
  answering it, refused at the start over `maxSize` or off `accept`, sized and hashed while it
  streams (cut off past its declared size), within the host's ceilings (`fileCeilings`: 100 MiB
  per file, 1 GiB per request; a request may only lower them), then offered to the optional
  **upload check** port (`uploadCheck`), which may refuse it. It resolves with `{ upload, name,
  type, size, hash }`; refusals are `FileTransferError`s with a `code`.
- An accepted answer names its uploads (`{ files: [{ upload }] }`): they move to the instance's
  `inputs/<request id>/` and are committed with the answer, which records their references and,
  in `uploadedBy` (by URI), who uploaded each. Names git reserves (`.git`, `.gitattributes`,
  `.gitmodules`) are refused, and concurrent uploads of a request share its ceiling. A
  decline, or the request's state exiting, drops them at once; `engine.expireUploads()` removes
  those no answer named within 24 h.
- `history.openFile(run, uri, { actor, range? })` gives `{ reference, content }`; it needs
  `run.read`.
- **Folder downloads** (statewalker-root#649): `history.openArchive(run, uri, { actor, format })`
  gives `{ archive, content }`, a folder as one archive of `format` (`"zip"` or `"tar.gz"`,
  `ARCHIVE_FORMATS`). `uri` is a **run folder URI**: `run:<instance>` (the instance whole: its
  `data/` and `inputs/`), `run:<instance>/data[/<folder>]`, `run:<instance>/inputs[/<folder>]` or
  `run:shared[/<folder>]`, with `?at=<stamp>` for the folder as it was at that history entry
  (`parseRunFolderUri`, `formatRunFolderUri`). The archive is made on the fly by webrun-vcs's
  `git archive` writers (the vcs layer's `archive`) and streamed as it is written: a file above
  1 MiB goes in streamed from the run folder or its LFS object, and the writer waits while its
  reader lags, so neither a file nor the archive is held whole. Its paths start at the folder
  named (`root/data/…` for `run:root`, `data/…` for `run:root/data`). `archive` is `{ uri, name,
  type, format }`: no size or hash, which are known only once it is written. It needs `run.read`;
  refusals are `FileTransferError`s (`invalid`, `not-readable`, `not-found` for no file there).
- **LFS:** `webrunVcs()` commits files above 1 MiB (`LFS_THRESHOLD`) as Git LFS pointers. The
  content goes to `.git/lfs/objects/<aa>/<bb>/<oid>` and an anchored `.gitattributes` line marks
  each pointer path, because git-lfs smudges only marked paths. A path that shrinks or is removed
  loses its line. Reads, `open(commit, path, range)` and restore go through the pointer.
- **Transfer streams** (`adapters/wire`): `serveFileTransfers(port, { files: { openFile:
  history.openFile, uploadFile: engine.uploadFile }, actor, run?, addressOf? })` serves the bytes
  of downloads and uploads over webrun-rpc on the same port as `views.connect` (A2UI frames are
  JSON strings, webrun-rpc's are structured messages, and each side ignores the other's).
  `fileTransfersClient(port)` gives a client `openFile(uri, { range? })`, `openArchive(uri, {
  format })` (served when `files` has `openArchive: history.openArchive`) and `uploadFile({
  surface, field, name, type, size }, bytes)`, as the profile's client functions name them. Engine API
  clients name `run` and `address` instead of `surface`. A refusal reaches the client as a
  `FileTransferError` with its code.

**State views** (`hitl`, `views`): `createStateViews({ surfaces: requestSurfaces })` is an
extension; `views.connect(run, actor, port)` serves a run's state data to an actor the host
identified, over any MessagePort-like port, as A2UI surfaces (one per record, id
`<instance>/<state>/<visit>/<key>`). The server names the client (its `hello.clientId` is
replaced). A request's surface binds `/request` (the envelope, read-only), `/draft/<property>`
(shared drafts: a ChoicePicker holds a list of one string), `/decline/reason`, and `/answer`:
agents write the answer whole there; people fill the drafts and press Submit or Decline (the
`submit` and `decline` actions). Every answer goes through `engine.data(run)`. A subscriber needs
`run.read` to see the run's surfaces; one that may not answer a request sees its inputs read-only.
A state's `surfaces/<State>.json` replaces the generated form, bound to the same paths. Every
display block gets a plain `text` in the data model (`/blocks/<n>/text`, `/request/display/<n>/text`);
a file block adds a Button calling the profile's client function `openFile` with its `uri`, and a
files request a Button calling `uploadFile` with `field: "/draft/<property>"` and its limits: the
renderer stages the files and writes their `{ upload, name, size, type }` list to that draft.

## Engine API and Run control

Programs that inspect or control the engine (a debugger, an operations script, a debugging
agent's tools) use the **engine API** (`debug`); whoever *answers* a request uses the A2UI
profile. `createEngineApi({ engine, history, library, start?, resume? })` gives operations that each take
the actor first and check one act with the access policy; a refusal throws `AccessDeniedError`
and goes to the host's **audit** port (`createEngine({ audit: { refused, accepted? } })`), an
accepted act that changes a run is recorded in its history with its actor. `api.as(actor)` binds
the actor (what a connection serves for its peer).

| Operations | Act |
|---|---|
| `publish(bundles)` (adds by hash, never removes) | `process.publish` |
| `processes()`, `start({ process, parameters?, runId?, paused? })` (a name's newest, or a hash) | `process.start` (`paused`: also `run.control`) |
| `definition(process, { run? })`: name, hash, version, description, `parameters` (JSON Schema), `chart`, `spawns` | `process.start`; with `run`, `run.read` on it, for a hash of its pinned closure |
| `runs(query)`, `run(run)`, `history(run, { since?, limit?, instance? })`, `instances(run)`, `stateData(run)`, `files(run, instance)`, `readFile(run, instance, path, { at? })`, `watch(run)` | `run.read` |
| `answer(run, address, write)` | `run.answer` and the addressee |
| `control(run)`; `watch` also streams Run control; `attach(run, changes?)`, `session(id)`, `updateSession(id, changes)`, `historyWindow(id)`, `timeline(id)`, `detach(id)` | `run.debug` |
| `pause`, `continue`, `step(run, { kind, instance?, focus? })`, `setBreakpoints(run, list)` | `run.control` |
| `force(run, { event, instance?, facts? })`, `fireNow(run, { timer, instance? })`, `move(run, { path, instance? })`, `edit(run, { variables?, files?, instance? })`, `answer(run, address, write, { as })` | `run.change` |
| `cancel(run, { grace? })`, `terminate(run)` | `run.cancel`, `run.terminate` |
| `restartFrom(run, { at, runId?, agents?, paused? })` | `run.restore` (`paused`: also `run.control`) |
| `archive(run)`: an ended run's repository to the host's archive store as one bundle, its folder off the run store, its index entry `archived` (`RunInfo.archived`); `reload(run)`: back into the run store from its bundle. A host without an archive store refuses both (statewalker-fsm#451) | `run.archive` |
| `open(run, { paused? })`: a stopped run, resumed by this engine through the host's `resume` (the Node host takes its lease: `RunLockedError` while another host holds it), paused as its debugger left it unless `paused` says otherwise; a live run as it is; an ended one refused (`RangeError`) | `run.control` |

At a host's start, `resumeRunning(api, actor)` opens every run the index shows running that the
engine does not advance yet, through `open` (so through the host's `resume`, which takes the
lease, and with the run's stored Run control): it resolves `{ opened, locked, failed }`, a run
another host holds (`RunLockedError`, exported by the main entry) in `locked`, never throwing for
one run. The browser host (`createBrowserEngineHost`) runs it at its Worker's start.

`run.migrate` is checked by the operations of migration (`dryRunMigration`, `migrate`: see [Migrating runs](#migrating-runs)). The **process library** behind `publish` is portable:
`filesProcessLibrary(files)` keeps `bundles/<hash>/` and `index/processes/<name>.json` in any
FilesApi (the Node host's is one).

Over **webrun-rpc**: `serveEngineApi(port, api, actor)` serves every operation on a MessageTarget
as `actor`, and `connectEngineApi(port)` is its client (the same operations without the actor;
`watch` is a streaming call). The Node host has `host.api` (runs started through it take the
host's lease), and `fsm-process run --stdio` serves it on the connection's `api` channel.

**Run control** is one object per live run, shared by every debugger: `status` (`running`,
`paused`, `stepping`), why it `stopped` (`entry`, `pause`, `step`, `breakpoint`), the `held`
proposals and the `breakpoints`. A paused run's proposals wait at the gate (timers coming due
too); handlers go on running. A step commits one held proposal: `into` stops at the next
proposal anywhere; `over` lets the steps inside the states it enters run and stops at the
instance's next proposal at the same depth or above; `out` runs until the instance left its
innermost composite state, or ended. With `focus`, the other instances' proposals wait.

**Breakpoints** (`state` entry, `event`, `spawn`, `data` key change, failed `check`) may be scoped
by `process` name, with a `condition` in the CEL subset (`compileCel`: paths, literals, comparisons,
`&& || !`, `in`, `size()`, `has()`) over `instance`, `process`, `state`, `path`, `event`,
`facts`, `source`, `variables`, `child`, `key`, `value`, `check`, and a `hitCondition` (`3` or
`>= 3`, `> 3`, `== 3`, `% 3`). An event breakpoint stops before the event commits (its proposal
waits); the others stop right after the step, write or spawn they watch.

**Debug sessions** are per debugger: `attach` gives one, known only to the actor who attached it
(any other gets `UnknownSessionError`), holding a `cursor` (a stamp; none: the run as it is now),
a `focus` (an instance path, or `process:<name>`), a `picked` state, `watches` (CEL-subset
expressions over the names breakpoint conditions see, plus `status` and `visits`) and a history
`window` (`{ since?, limit? }`, or `{ follow: true, limit? }`: the run's last entries; by default
the last 100). `updateSession(id, changes)` changes them (`null` clears). Its view is the run at
the cursor, restored read-only (the last run commit at or before it plus the logged entries after
it): moving the cursor fires nothing and writes nothing. It shows the instances in focus and each
watch's value (or error) in each of them. **History** (`historyWindow`) is the entries of the
window, in focus; **Timeline** (`timeline`) is the visits the window overlaps, computed from the
history: each state's visit with its `depth`, `from`/`start` and, once it ended, `to`/`end` and
`duration` (ms).

**Debug state outlives the host.** Run control (paused or not, why it stopped, the breakpoints
with their hits) and every Debug session (owner, cursor, focus, picked state, watches, window) are
kept in the run store beside the run, never in its history (`/debug/runs/<run>/`, owned by
`debug/debug-store.ts`). Opening a stopped run restores its Run control: without `paused`, it
opens paused if a debugger held it; its breakpoints are armed before anything commits. An
`attach` restores the actor's most recently used session on the run that is not attached now
(detached ones too), with its id and settings; `changes` apply on top; the next attach gets a new
one.

**Restart from here** (`restartFrom`) makes an **alternative**: a new run, owned by its actor,
that continues the run from the last step at or before `at` (a point inside a step's work restarts
the step: the resumed visit runs again). Its history is a **branch of the original's run
repository**: the alternative has its own run folder, linked to the original's `.git` as a git
linked worktree on the branch `alternatives/<alt>` (`/runs/<alt>/.git` is a `gitdir:` file;
`/runs/<orig>/.git/worktrees/<alt>/` holds the link), and its first commit's parent is the
original's run commit at or before the point. Its `run.json` and run index entry carry
`alternativeOf: { run, stamp, commit }`. The original is never changed. Its log up to the point is
copied into the alternative's folder, so its history and every restore before the point read the
same as the original's. The worktree link is locked (`.git/worktrees/<alt>/locked`), so git's
maintenance (`git worktree prune`, `git gc`) never drops it. With `paused` the alternative starts
with its proposals waiting for a debugger; `history.resume(run, { paused })` and the Node host's
`open(run, { paused })` resume any run that way. Deleting or archiving a run takes its
alternatives' history with it.

A host that leases its runs passes `resume(actor, run, { paused, prepare })`: it takes the
alternative's lease, runs `prepare` (which writes the alternative) and hosts it, as the Node host
does; two restarts with one id at once are refused (`RunIdError`) before either writes.

Agents: with `agents: "recorded"` (the default) the alternative's agent states replay the
original's calls (same instance, state, visit and call number, with the files each wrote) through
the host's adapter named `recorded`, and no agent is called: register
`recorded: recordedAdapter(recordedCalls(history))` in `createAgents`. With `"live"` they call
agents, bound as in the original.

**Debug surfaces**: `createDebugViews(api).connect(run, actor, port)` serves one debugger over the
A2UI profile (after `run.debug`): its own hub with a `session` surface (fields `cursor`, `focus`,
`watches`, `window` it writes; `view`, `history`, `timeline`, `problem` the engine writes; action
`restart`) and a `control` surface (`control`, actions `pause`, `continue`, `step`), each act
checked by the engine API as the connection's actor. Closing the connection detaches the session.

**The debugger's surfaces** (statewalker-root#668): `createDebuggerViews(api).connect(target, actor,
port)` serves the debugger's panels, one surface per panel, each projecting one engine object
through its custom component; the contract (panels, components, fields, actions and their inputs)
is `debug/debugger-contract.ts`, imported by the engine and the renderers alike. The target is a
run (attaching a Debug session, or joining one by `session`: the connections of one session show
its cursor, picked state and watches alike) or a process definition (its chart, and Start, paused
or not). Every panel carries `context` (mode, run, session, cursor, picked state), so a panel
placed alone follows the picked state. At the live edge the toolbar's commands drive Run control;
behind it, and in a finished run, they move the cursor (`debug/cursor-commands.ts`) and fire
nothing; Run control's acts on a finished run are refused. Cancel and Terminate end a live run;
Restart from here names the alternative it creates in the toolbar's `started`, as Start does, so
the page opens it. Over a Worker:
`serveDebugger`/`connectDebugger`, whose `close()` ends the connection on the engine's side too.

**Debugger changes** need `run.change` and are recorded with their actor: a forced event is a
step `source: "forced"`; fire-now commits a pending timer's firing at once, as a forced step with
the timer's facts; a token move is a step `source: "moved"` (the states of the common prefix keep
their visits; the others exit innermost first and the new ones enter); a data edit writes `write`
entries for its files, then an `edit` entry with the variables it changed; answering as someone
else records the answerer as `actor` and the debugger as `by`.

## History queries

Named queries over a run's history, in Datalog (statewalker-root#647), for tools that work on runs
(debuggers, migrations); agent states do not get them as tools. On the engine API,
`api.query(actor, run, query, limits?)` needs `run.read`:

| Query | Arguments | Rows |
| --- | --- | --- |
| `alive` | `at?` (a stamp; the last entry when absent) | the instances started and not ended at it: `instance`, `process`, `started` |
| `visits` | `state`, `instance?` | each visit of the state: `instance`, `visit`, `from` and `to` (the stamps that entered and left it; no `to` while active) |
| `lastWrite` | `instance`, `variable`, `at?` | the last change of the variable at or before the stamp: its `stamp`, and its `value` or `removed` |

`history/queries.ts` derives the facts from the entries in stamp order (`historyFacts`), one table
per entry kind, keyed by each entry's position `N`: `entry`, `start`, `child`, `life`, `ended`,
`step`, `entered`, `visit`, `change`, `value`, `wrote`, `removed`, `request`, `answered`, `closed`,
`agent`. A span (an instance's life, a visit, a variable's value) carries its end as a position
too, `OPEN` while open, so "alive at" and "the last write before" need no negation, which the
engine does not have. A migration counts as a change of the variables its snapshot changed or
dropped. Rows carry stamps a debugger can jump to.

**Limits** (statewalker-root#639: history queries run within the run limits). A query reads at
most `maxEntries` history entries (100,000) and runs within the engine's `maxFacts` (1,000,000,
the facts of the tables the query reads included: `life` and `start` for `alive`, `visit` for
`visits`, `change` for `lastWrite`, `NAMED_QUERY_TABLES`), `maxIterations` (100) and `maxTimeMs`
(2 s): `HISTORY_QUERY_LIMITS`. The host sets its own with `createEngineApi({ queryLimits })`; a
query's `limits` only narrow them. Past one, the query throws a `HistoryQueryLimitError` naming it
(`TooManyEntries`, `TooManyFacts`, `TooManyIterations`, `Timeout`). Free-form rules are not
offered on the API yet.

**Kept facts** (statewalker-fsm#348). The engine API keeps each run's facts between queries
(`debug/query-facts.ts`) as a `HistoryFactFold`: the tables the named queries read, each entry's
stamp and the values its variables were set to, never the entries. A query folds on from the
fold's last entry, reading a page of the history `since` its stamp (for a running run, the last
chunk of each instance still running); a run that ended logs nothing more, so once its fold reached
its last entry a query reads no log chunk at all. While a run runs, an entry one instance stamped
before another's last may be stored after it, and a fold read on from there passes it over: an
answer on a running run can lack it, until the first query that finds the run ended, which folds
it again from its first entry, once. The folds kept stay within a budget of their estimated bytes
across runs (`HistoryFactFold.bytes`: `FOLD_ENTRY_BYTES` an entry, about 0.37 KB measured, and the
values' text), the runs queried last kept (`createEngineApi({ queryFacts: { bytes } })`,
`QUERY_FACTS_BYTES` = 40 MB; 20 MiB in `DURABLE_OBJECT_MEMORY_PROFILE`); a run over it on its own
is answered and not kept. Archiving a run drops its fold.

## The explorer

`createExplorer({ api, engine })` (`explorer`) projects the engine API as A2UI surfaces for people
who browse processes and runs (ADR engine-api-and-ui-projection: the A2UI profile is the one wire
to UI subscribers). `explorer.connect(actor, port)` serves one actor, as the host identified it,
its own hub over a MessagePort-like port; what it shows is what the engine API gives that actor,
so the access policy decides it. Surfaces are refreshed on the engine's events; `refresh()` after
a publish, `close()` waits for reads in flight.

| Surface | Data model | Actions |
|---|---|---|
| `library` | `/processes`: `{ name, hash, hashes, version, description }` per process the actor may start (component `ProcessLibrary`) | `choose { process }`: opens its Start form |
| `start` | `/process` (`name`, `hash`, `version`, `description`), `/draft/<parameter>`: an input per parameter, as request forms show them (TextField, ChoicePicker for an enum, CheckBox for a boolean, a JSON TextField for objects and arrays) | `start` (a submit): starts a run with the parameters typed, and opens it |
| `runs` | `/runs`: `RunInfo` plus `requests` (the open ones: `instance`, `state`, `visit`, `key`, `kind`, `message`, `surface`) per run the actor may read, newest first (component `RunList`) | `open { run }` |
| `run` | `/run` (`RunInfo`), `/instances` (`instance`, `process`, `hash`, `status`, `path`, `parent?`), `/requests`, `/charts` (each process's chart by hash) (component `RunView`) | `cancel`, `terminate` |

The contract (surface ids, components, actions and their inputs, the data models' types,
`draftPath`) has one definition, `explorer/contract.ts` (`EXPLORER_SURFACES`, `EXPLORER_COMPONENTS`,
`EXPLORER_ACTIONS`, `ExplorerModels`): the projection and every renderer import it. In the browser,
`serveExplorer(self, explorer, actor)` (Worker) and `connectExplorer(worker)` (page) carry the
explorer's port, as `serveViews` / `connectViews` carry a run's views; `serveViews(self, views,
actor, { files })` also serves the run's file transfers on each views port once its views listen.

Subscribers write only the Start form's drafts. Requests are answered through the run's state views
(`views.connect`), whose surface ids `/runs/…/requests/…/surface` names. `ProcessLibrary`,
`RunList` and `RunView` are rendered by `@statewalker/fsm.process.view-shadcn`.

## Run in the browser

The engine runs in a page **Worker** (not a Service or Shared Worker), for local single-user use.
The browser needs no entry of its own:

```ts
// engine.worker.ts
import {
  createBrowserEngineHost, createStateViews, requestSurfaces, serveViews,
} from "@statewalker/fsm.process";

const me = { kind: "person", id: "me" } as const;
const views = createStateViews({ surfaces: requestSurfaces });
const { api, engine, history, resumed } = await createBrowserEngineHost({
  actor: me,
  bundles, // published at start (a promise is fine: `fetchLibrary(...)`)
  extensions: [views.extension], // beside the history's
});
serveViews(self, views, me, { files: { openFile: history.openFile, uploadFile: engine.uploadFile } });
const run = await api.start(me, { process: "Expense" }); // takes the run's Web Lock

// the page
import { connectViews } from "@statewalker/fsm.process";
import { ClientStub } from "@statewalker/webrun-views";
const worker = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module" });
const client = new ClientStub("page").connect(connectViews(worker, runId));
```

- **`createBrowserEngineHost({ actor, bundles, extensions })`**
  (`src/adapters/browser/host.ts`, statewalker/statewalker-fsm#172): the one browser host set-up,
  what an app's page Worker runs. It puts the runs on OPFS (`opfsRunStore`), history without a
  reflog (OPFS has no append), the page-lifetime clock and `singleUserPolicy(actor)`, and builds
  the engine API whose start and resume take the run's Web Lock first (`RunLockedError` when
  another tab holds it), release it when the run ends, and at once when the start fails. At start
  it publishes `bundles`, then resumes the runs an earlier page load left running
  (`resumeRunning`; `resumed` says which, those another tab holds are left to it). `runStore`,
  `lock`, `clock` and `policy` replace the defaults (tests run it on Node with them).
- **`opfsRunStore`** (`@statewalker/webrun-files-browser`): in a Worker, log appends go through a
  sync access handle kept open while they continue (under 1 ms each), flushed after each. Outside
  a Worker they go through `createWritable`. A torn last line is cut back when a file is next
  appended to. Reads return one whole version of a file, even when a rewrite commits during the
  read (statewalker/webrun-files#70).
- **`webLocksRunLock()`**: the run lock, one Web Lock per run (`fsm-process.run:<run>`), shared by
  the origin's pages, Workers and tabs. The host takes the run's lease before it starts or resumes
  it, and releases it when the run ends. A lock lives as long as its holder: closing the tab or
  terminating the Worker frees it at once, with no expiry to wait for (so `runLockSuite`'s expiry
  test does not apply). A lease taken with `steal` from another context is lost: `onLost` is
  called.
- **`systemClock()`**: `Date.now()` and one `setTimeout` alarm. An alarm already due fires on the
  next tick.
- **Tests:** `pnpm test:browser` runs every engine scenario in headless Chromium (Vitest browser
  mode, Playwright): in the page on an in-memory store, and in a Worker on OPFS. The scale
  scenarios run at their CI size there (`CI_SCALE`, `ScenarioHost.scale`). It also runs the port
  suites of the browser adapters and an end-to-end page-Worker run. CI runs it on pull requests
  touching the engine (`.github/workflows/engine-browser.yml`). Locally it needs Playwright's
  Chromium (`pnpm exec playwright install chromium`).

## Agent states

A state with a prompt, `prompts/<State>.md`, is an **agent state**. After its handlers, and before
its trigger, the engine makes one **agent call** through an **agent adapter**. The trigger then
checks the real results.

```ts
import { createAgents, scriptedAdapter } from "@statewalker/fsm.process";

const agents = createAgents({
  adapters: { scripted: scriptedAdapter({ standIns }), claude: cliAdapter },
  default: "scripted",
  tools: { search: searchTool },      // host tools, listed by name in a tool set
  models: { fast: "claude-haiku-5-5" }, // model aliases
});
const engine = createEngine({ runStore, clock, loader, policy, agents });
await engine.start({ process, actor, agents: { default: "claude", states: { Review: "scripted" } } });
```

- **Without `agents`**, an agent state fails at its start: the step check `agent` gives the reason.
- **The adapter** is chosen, in order, by:
  1. the run's binding: `states["<Process>/<State>"]`, then `states["<State>"]`, then `processes["<Process>"]`;
  2. the state's `agent.adapter`;
  3. the binding's `default`;
  4. the hook's `default` (or its only adapter).

  A run keeps its binding in `run.json`, so a resumed run uses the same adapters.
- **Agent options** come from a state's `agent` in the chart (`model`, `tools`, `timeout` as a duration like `10m` or a number of ms, and
  options for the adapter). Every `agent` along the state's path applies, the nearer one winning, so
  the root state sets them for the process. A model alias resolves through `models`.
- **The prompt** is built from:
  - the state's description and outcome;
  - its declared inputs, with whether each file is present and each variable's value;
  - its declared outputs;
  - how the state's previous visit ended, when it was left with a reason, or, on its first visit,
    why the process came here, when the step that entered it gave a reason;
  - `prompts/<State>.md`.

  `prompts/_system.md` is passed as `system`.
- **The previous visit's reason** is the latest reason since the state's previous visit ended. A
  reason is a step's `facts.reason`, or a failed check's message. The prompt gives it under "How
  the previous visit ended", not as a rejection: a reason can be about the inputs (a later state
  sending a person's answer back) rather than the agent's work (statewalker-fsm#323). Handlers and
  triggers read it as `ctx.previousReason`.
- **The entered reason**: on a state's first visit, the reason of the step that entered it (a
  `FindSpec` sending `notFound` with a reason to `AskSpec`), under "Why the process came here"
  (statewalker-fsm#342). Handlers read it as `ctx.enteredReason`; a later visit gets
  `previousReason` instead.

**The port** (`AgentAdapter`): `run(call, { signal })` streams `text`, `tool` and `usage` events,
ending with one `result` (`outputs`, `summary`, `usage`). `resumes: true` declares that the adapter
goes on from `call.transcript`, given on a call's later turns (see "An ask ends the call's turn",
below). The call carries:
- the prompt and the system prompt;
- the outputs, as a JSON Schema;
- a FilesApi view of the run, by default the instance's data folder (`files` in `createAgents`
  scopes it otherwise);
- the call's `tools`, and `ownTools`: the agent's own tool names;
- the agent options;
- `previousReason` or `enteredReason`, the reason the prompt shows, set exactly when it does: a
  stand-in reads it there, never from the prompt's wording (statewalker-fsm#417);
- the call's `source`: run, instance, process, state and visit.

The signal aborts when the state exits, on cancel, or at the timeout. `eventStream(start, signal)`
turns a push source (a child process's output, RPC notifications) into such a stream.
`agentAdapterSuite` (conformance entry) is the port's suite: every adapter passes it.

**What is kept.**
- Only declared output variables are kept.
- The call's own file changes (made through `call.files`; another visit's writes are never
  touched) are kept for declared output files, recorded as writes and committed with the step.
  An output path may be a pattern (statewalker-fsm#428; `definitions/path-patterns.ts` owns it): `*` matches
  within one folder, `?` one character, `**` (a whole segment) any folders below; every other
  character is literal. `{ "path": "issues/*.md" }` keeps every file the agent writes that
  matches, each recorded as its own write; a required pattern needs at least one matching file
  after the call. Input paths are never patterns (P5);
  every other change is undone. An aborted call's changes are all undone, and its files refuse
  writes once it has ended. An adapter writes through `call.files` (a CLI adapter syncs its
  directory back through it).
- An adapter error, a stream without a result, a missing required output, or a timeout is a failed
  step check `agent`. So is a call that produces none of its state's outputs when every one is
  `required: false` (it returns no declared variable and changes no declared file): nothing would
  change for the trigger to see, and the state would wait forever (statewalker-fsm#317). There
  are no retries.

**Recording and replay.** Each call is an `agent` history entry: the prompt, the summarised events,
the outputs kept, the usage, the adapter and the model, or the error.
- Restore folds a call's outputs and files from history, so replay never calls an agent.
- **A visit's call is a recorded job** (`core/agent-jobs.ts`, statewalker-root#696): the job
  `agent.<State>.<visit>` of its instance, run by the engine's executor over the hook and the
  adapter (both unchanged). A visit that runs again (a reload, a replay) gets the job's outcome back
  and is not called again; the outcome is applied (variables, then the files that differ) and the
  call recorded once (`applied` in the job's record). The call writes through **staged files**
  (`core/staged-files.ts`, in `jobs/<key>.files/`), applied with the outcome: a crash mid-call
  leaves no partial file. An agent call is not idempotent: found interrupted after a crash, it
  fails (recovery `fail`), and the visit fails its `agent` check. Snapshots no longer keep
  `agentCalls`.
- **An ask ends the call's turn** for an adapter that resumes (`resumes: true`;
  statewalker/statewalker-fsm#152). A mid-call `ask` whose form is still open throws inside the
  call and aborts the call's signal. The turn's job ends `done`, and its outcome holds the turn's
  slice of the call's **transcript** (`core/agent-transcript.ts`): the text and tool events, the
  tools the engine served with their results, the turn's usage, the ask, and the files it touched
  first. The visit waits on the form. A reload restores the form, waits again and runs nothing
  again. Once the form closes, the next turn is a fresh call, the job `agent.<State>.<visit>.t<n>`.
  It gets `call.transcript`: the earlier turns, with each ask's answer (or why there is none) as
  that ask's tool result. The call's files so far are staged again. The call keeps one call's
  rules:
  - its asks are numbered on;
  - writes to files that are not outputs are undone at its end, whichever turn made them;
  - each turn's usage is summed, a `result.usage` counting for its own turn;
  - the progress view goes on;
  - it is recorded once, with every turn's events.

  An adapter that does not resume keeps its ask inside the call, and a reload while it waits fails
  the visit. A crash in the middle of a turn fails the call, as before.

**Tool sets.** A state's `agent.tools` lists the call's tools by name:
- engine tools: `ask` publishes an input request on the state (`agent-ask-<n>`), and gives its
  answer (ending the call's turn while it is open, for adapters that resume); `read_data` reads the instance's variables and files and the run's shared data;
- the host's tools;
- any other name, which is passed to the adapter in `ownTools`. For the `claude` preset these are
  the whole built-in set (`--tools`): a tool the chart does not list does not exist for the agent.
  An agent state with file outputs needs `Write`; the build warns without it, also when it lists
  only `Bash`, `Edit` or `MultiEdit` (A1). One that can be visited again (a send-back, a loop)
  also needs `Read`: Claude Code's `Write` refuses to overwrite a file the agent has not read in
  its session, and the file of the earlier visit is there (A4, a warning). A variable the state's
  trigger assigns is not one of its outputs: the agent could write it (A2, a warning).

**Progress.** While its agent works, an agent state shows the view `agent-progress`: its latest
lines, tool calls and running usage.

**Scripted stand-ins.** `scriptedAdapter({ standIns, loader })` plays calls with functions keyed by
`<Process>/<State>` or `<State>`. With a `loader`, it also uses the bundle's `scripted/` exports. A
stand-in returns a result, or yields events, and may use `call.files` and `call.tools`. It reads
the state's declared input variables from `call.inputs` (every call carries them); reading a name
the state does not declare gives `undefined` and a warning in the call's events, and the build
warns about it too (P9). Through an
isolating loader (the Worker Loader, worker threads, Web Workers) the stand-in runs in the loaded
worker: its call's tools and files are reached back in the engine, and its events come back when it
ends. The scripted
adapter resumes: a later turn runs the stand-in again from its start. The tool results of the
earlier turns are served from `call.transcript` in call order, so a stand-in must call its tools in
the same order up to its last ask, and the events it yields until then are not streamed again.

**Answerer agents.** `answerer({ views, run, actor, adapter })` connects an agent to a run's state
views as its own actor. It answers every open request it may answer: the adapter gets the request
as its prompt, and the answer schema as its outputs. It writes `/answer` through the A2UI profile,
so the engine records the agent in `answeredBy`.

**Refused at start.** A run is refused at start or resume (`EngineConfigError`) when one of its
pinned processes has an agent state whose adapter is not registered, or cannot run on this runtime
(`adapter.unavailable()` gives the reason: the CLI adapter where processes cannot be spawned).

## Migrating runs

A run executes its pinned closure until it ends: publishing a new version changes nothing for the
runs already running (`api.runs(actor, { pinned: hash })` lists them by pinned hash). An operator
moves one run to a changed process only on request (statewalker-root#663):

- `api.dryRunMigration(actor, run, { to })` (`run.migrate`): what the migration would do, planned on
  a copy of the run at rest (`planMigration`, core's `migration.ts`); nothing is written. It
  reports, per instance, the steps that ran, the renames, the new active path, the requests
  withdrawn, and its problems (`busy`, `process`, `version`, `path`, `inputs`, `cleanup`, `script`,
  `approval`).
- `api.migrate(actor, run, { to })`: the dry run again, applied only when clean. A live run must be
  quiet (no transition, cancel, held proposal or job in flight); it is released from memory
  (`engine.release`), migrated (`history.migrate`, history's `migration.ts`) and resumed. Otherwise
  it throws a `MigrationError` carrying the report, and nothing changes.

`to` is a published name (its newest version) or a root hash. Each instance moves to its process's
hash in the new closure, by its own process's ladder:

1. the same hash: nothing;
2. the new version's **migration steps**, from the run's version to the new one, in order: each
   step's `states` renames (the active path, the visit counters, and every record of a visit:
   forms with their drafts, views, trigger records with their `enteredAt`, so timers keep their
   time, job records, cleanups, outputs), then its `migrate`;
3. an **agent-written script**, data only (`AgentScript`: per instance, renames, variables set or
   unset, files), proposed by the host's `migrationAgent` on `dryRunMigration(…, { agent: true })`
   and applied only by a person (`actor.kind === "person"`);
4. the **automatic remap** of the active leaf, when its name appears once in the new chart;
5. the **checks**: the active path ends at a leaf of the new chart, the data fits the active
   states' declared inputs, a removed state's recorded cleanups still have their kind. An open
   request stays when its ask is still declared and accepts its draft; otherwise it is withdrawn
   (a `close` entry) and asked again when the handler runs on resume.

A process folder writes its steps as `migrations/<from>-<to>.json` (`{ "from": 1, "to": 2,
"states": { "Fill": "Enter" } }`), with an optional `migrations/<from>-<to>.ts` exporting a pure,
deterministic `migrate(input, ctx)` that returns `{ variables?, path?, files? }` (`ctx.now` is the
migration's time; `ctx.readFile` reads the instance's data). The build checks them (rule M1): they
go forward, make one chain up to the process's version, and rename to states of the chart.

A migration is stored as one `migrate` entry per instance, holding the instance after it whole,
stamped one after another (`act`), after the `close` and `write` entries it made, with a full run
commit. Replay folds the entry and never runs a migration again; a restore at a stamp inside an act
reads the run at its end. **Undo** is Restart from here at the step before the migration: the
alternative runs the old version.

## Alternatives and job records

**Restart from here** (`history.alternative`, `api.restartFrom`) takes the original's job records
by where each stood in its history at the point (`branchJobRecord`, decision 12 of
statewalker-root#687): a job whose outcome was in the history by then (its visit ended, its agent
call recorded) is inherited and never repeated; one under way at the point or requested after it
runs again (`live`, the default) or keeps the original's outcome (`AlternativeOptions.jobs`:
`{ [kind]: "recorded" }`; a different input still supersedes it). A spawn whose child is in the
alternative keeps that child, running or ended as it was. Recorded agents still replay through the
host's `recorded` adapter (their calls are recorded as its calls).

## Cloudflare Workflows' API

The engine offers Cloudflare Workflows' API on its own records, with no Workflows engine
(statewalker/statewalker-root#884; decision 6 of statewalker-root's ADR "jobs as workflows"). The
names, argument shapes, status values, errors and step config (`retries` with `limit`, `delay` and
`backoff`; `timeout`; `sensitive`) are Cloudflare's, taken from workerd's open-source engine
(`src/workerd/server/workflows/workflows.js` v1.20261207.1, Apache-2.0) and `workflows.d.ts`; the
sources cite the lines (`src/workflows/`).

**The step API in a state.** A handler gets `ctx.step`: `do(name, [config], callback)`,
`sleep(name, duration)`, `sleepUntil(name, timestamp)` and `waitForEvent(name, {type, timeout})`,
as a `WorkflowEntrypoint`'s `run(event, step)` does, so workflow code runs unchanged in a state:

```ts
export async function Charge(ctx: StateContext) {
  const order = await ctx.step.do("read", async () => loadOrder(ctx.variables.id));
  await ctx.step.do("charge", { retries: { limit: 3, delay: "10 seconds" } }, () => charge(order));
  const receipt = await ctx.step.waitForEvent("receipt", { type: "receipt", timeout: "1 day" });
  ctx.variables.receipt = receipt.payload;
}
```

- Its records are the visit's, in the instance's step journal (`instances/<instance>/steps.json`,
  `core/step-journal.ts`). A handler run again (a resumed run) replays from the top, as workerd's
  engine does: a step that completed returns its result, a failed one throws its error, a wait
  keeps its deadline. A new visit of the state starts afresh.
- An attempt is recorded before its callback runs. One found started (the host stopped in it)
  counts as a failed attempt and is retried at once, workerd's behaviour.
- Waits run on the engine's clock (a `step` timer on its one alarm). A handler that only sleeps,
  waits out a retry's delay or waits for an event rests: the run rests, may be released and
  resumed elsewhere.
- Events come from `RunHandle.sendEvent` (`run.answer`), buffered until a wait of their type takes
  them, oldest first.
- Once the visit exits or times out, its steps throw `WorkflowAbortedError`.
- Errors cross between the code and the steps as across workerd's RPC (`acrossRpc`): JavaScript's
  own error types keep their type; any other arrives as an `Error` whose message names it, so a
  step that times out throws `Error: WorkflowTimeoutError: Execution timed out after …ms` into the
  code, as on workerd and CellB. The binding's errors reach its callers the same way
  (`Error: WorkflowError: (instance.not_found) …`).
- Differences from workerd: results are stored as JSON. Rollbacks and `ReadableStream` results are
  refused.
- The step runtime itself (`createWorkflowStep`) runs on any port: a journal, a clock, waits.
- A handler run in another isolate (the Worker Loader, the isolated pool's workers) gets the same
  `ctx.step` (statewalker-fsm#474). The step runtime runs there, next to the code, generated from
  its own source (`stepRuntimeSource`, `stepHostSource`), and the engine serves it a port over the
  handler's calls (`core/step-host.ts`). The port gives the visit's records and events, the
  engine's clock and its `step` timer's waits, and the visit's abort. Steps are journaled through
  the engine before their effect runs, and a call whose worker took it up is never run again. So a
  step that started is not started twice by the pool. While such a handler only waits in its
  steps, its call rests. A rest that outlasts the call's wall budget ends the call: work the code
  runs beside a step wait it did not await is dropped, and the handler runs again at the wake, as
  after a reload. So code outside steps may run again; put effects in steps (statewalker-fsm#482).

**The instance API.** `fsmWorkflow(engine, { process, actor })` is a Workflow binding over the
engine's runs of a process: `create({ id, params })` starts a run (the id is the run id, `params`
its root variables), `get(id)`, and an instance's `status()`, `pause()`, `resume()`,
`terminate()`, `restart({ from })` and `sendEvent({ type, payload })`.

| Instance API | On the run |
|---|---|
| `status()` | `paused` (gate held), `running` (the engine at work), `waiting` (resting: a request, a timer, a step's wait), `complete` (output: the root's variables), `errored`, `terminated` |
| `pause()`, `resume()` | hold and release the run's gate (`run.control`) |
| `sendEvent` | answers the open input request whose id is `type`, accepting `payload`; otherwise goes to the step API's waits |
| `restart()` | resets the root's variables to `params` and moves back to the start (`run.change`) |
| `restart({ from: { name } })` | moves to the state `name`, keeping the data |
| `terminate()` | terminates the run: its exit handlers unwind it |

An ended run is known only to the engine that ran it, and cannot be restarted.

**Conformance.** `test/workflows/conformance.test.ts` runs the same workflow code as a Workflow on
CellB (`test/workflows/cellb/`: a project run in-process on a manual clock; CellB is a dev
dependency pinned to cellb.dev `7ab9010`, which runs workerd's engine since
statewalker/cellb.dev#494), on workerd's engine hosted in-process (`workflows.js` vendored
unchanged as a test fixture, `test/workflows/workerd/`), on the step runtime, and inside an FSM
state. All four must observe the same steps (`subscribe()`'s step events), statuses, outputs and
errors. CellB's catalog dependencies are pinned by overrides in `pnpm-workspace.yaml`, since pnpm
does not resolve another workspace's catalog.

## Durable Object runtime (`./durable-object`)

For workerd, CellD and CellB. The entry imports nothing from Cloudflare: the runtime's objects
(`ctx.storage`, `ctx`, the Worker Loader binding) are passed in, typed as plain objects in
`src/durable-object/types.ts` (a test reads the entry's import graph and refuses `cloudflare:`).

- **`sqlRunStore(ctx.storage)`**: the run store on the object's SQLite storage, a full FilesApi
  with `append`. Layout `extents`, version 1, recorded in `fs_meta` (a newer version is refused):
  one `fs_entries` row per file or directory (explicit directories, a `parent` column for
  listings) and content in `fs_extents` keyed by `(fid, byte offset)`, so files of any size are
  stored (a SQLite value holds at most ~2.2 MB) and an append rewrites at most a 16 KiB tail. A
  write streams into a fresh fid and one transaction swaps it in: a failed write leaves the old
  file; content of a write that never finished is swept when a store opens. One store per object.
- **`alarmClock(ctx.storage)`**: `Date.now()` and the object's storage alarm; the object's
  `alarm()` calls `clock.fire()`.
- **`durableObjectRunLock(ctx)`**: the run's object is the lock between hosts (one instance per
  id); this lock keeps two engines in one object from advancing the same run.
- **`workerLoaderProcessLoader({ loader: env.LOADER, source })`**: workerd cannot import code
  (no `import()` of a `data:` URL, no eval), so each bundle runs in its own worker, loaded by
  definition hash through the Worker Loader, behind a shim (`SHIM`). The shim describes each
  trigger (its watches and kind), and an evaluation is one plain call, given the snapshot of the
  trigger's watches, run by the engine's evaluator (`triggerRuntimeSource`). The shim and the
  trigger helpers are the engine's own functions as source, so a host may build the engine with
  kept names and minified, for ES2018 or later; a build lowered below ES2018 is refused when the
  shim is made, naming the floor (statewalker-fsm#368, #423). The engine calls
  handlers over RPC: the shim rebuilds a state context from a copy (state, visit, item, variables,
  time) and function stubs; the variables' changes travel as diffs with every call and result and
  are applied in place to the engine's; fire-and-forget calls (`show`, `log`) are flushed before
  any result; exit handlers (`exits/`) and cleanup kinds (`cleanups/`) are called the same way,
  with the exit context; the host's stubs are released once a call's result and its lingering
  calls are done; errors keep their own properties (a stale shared
  write's `code`). Changes the engine makes to the variables while a call runs are not seen by
  that call. The loaded workers have no network (`globalOutbound: null`).
- **`mountedRunStore(base, { "/index/runs": files })`**: a store whose paths under a mount go to
  other files (the run index kept by the host's run directory).

### The run object and the run directory

A host on a Durable Object runtime has **one object per run** and **one run directory** (an object
per host). It declares its own classes and forwards the runtime's calls (the entry does not extend
Cloudflare's `DurableObject`):

```ts
import { RunDirectory, RunObject } from "@statewalker/fsm.process/durable-object";

export class FsmDirectory {
  constructor(ctx) { this.directory = new RunDirectory(ctx); }
  fetch(request) { return this.directory.fetch(request); }
}

export class FsmRun {
  constructor(ctx, env) {
    this.run = new RunObject(ctx, {
      policy,                                   // the host's access policy
      loader: env.LOADER,                       // a Worker Loader binding
      directory: env.DIRECTORY.get(env.DIRECTORY.idFromName("directory")),
      actorOf: (request) => authenticate(request), // undefined refuses (401)
      api: (channel, actor, run) => { /* the engine API (statewalker-root#661) */ },
    });
  }
  fetch(request) { return this.run.fetch(request); }
  alarm() { return this.run.alarm(); }
  webSocketMessage(ws, message) { return this.run.webSocketMessage(ws, message); }
  webSocketClose(ws) { return this.run.webSocketClose(ws); }
  webSocketError(ws) { return this.run.webSocketClose(ws); }
}
```

The explorer and debugger apps' default workerd host was such a pair of classes, the app's build
and the engine file beside them (statewalker/statewalker-fsm#392). The apps now run on
statewalker-platform as its processes application ([apps/processes](https://github.com/statewalker/statewalker-platform/tree/main/apps/processes),
statewalker/statewalker-fsm#470).

- **`RunObject`** serves `…/<run>/start` (`POST {process, parameters?, paused?}`: a published
  name or hash, started paused when asked, which needs `run.control` too; 409 once the object holds a run or a start is under way; a run id is one path segment
  of `A-Z a-z 0-9 . _ -`, not starting with a dot, else 400), `…/<run>/status` and `…/<run>/connect` (a WebSocket).
  The runtime runs one instance of an object id, so the run's object is the run lock between
  hosts. It keeps the run repository in its own SQLite store, the run index in the run directory
  (`mountedRunStore` at `/index/runs`), its timers on its storage alarm, and loads processes
  through the Worker Loader from the directory's bundles. When the object is created again (after
  an eviction, or by its alarm) it resumes a running run (due timers fire) before serving anything.
  Each event it handles (a start, a message, an alarm) ends once the run has been quiet for
  `quietFor` ms (50 by default), so its writes settle inside the event.
- **A long run spreads over events** (statewalker-fsm#226; `durable-object/slice.ts`): an event
  carries at most one slice of the run, `EVENT_SLICE` (1,000 commits or 10 s, whichever first;
  the `slice` option). The engine's `pacer` makes every commit over the slice wait. The object
  then asks for its alarm now (`AlarmClock.wakeSoon`, beside the engine's timers on the one
  alarm), and the alarm's event begins the next slice. An object evicted in between is created
  again by that alarm and resumes the run from its storage. On workerd time passes only across
  I/O, so the commit count bounds a slice of pure CPU. A run of 104,770 history entries takes 8
  events of at most 9.6 s of CPU each (the limit is 30 s per event). The run repository's repacks
  (every 1,000 commits and at the run's end, statewalker-fsm#414) are admitted by the same pacer at
  their cost in commits (`Pacer.admit(cost)`): a slice's repack takes an event of its own, and a
  slice begins only the work waiting that it holds. The same holds for the commits waiting, one
  per run at most, and a run's start counts in the slice as a commit (statewalker-fsm#520): an
  engine object holding many runs spreads them over events (1,000 runs started at once: 5 events,
  the largest 16.3 s of CPU on the isolate's thread).
- **`RunDirectory`** keeps the published bundles (by hash, with each name's index; nothing is
  removed) and the run index, in its own SQLite store, in the Node host's layout. Run objects
  reach it over `fetch` (`runDirectoryClient`).
- **The engine API spanning objects** (statewalker/statewalker-root#770): each `RunObject` has the
  engine API of its one run (`run.api`, served on `POST …/<run>/api`, `run-calls.ts`); its `start`
  starts the object's run. Given `RunDirectoryOptions` (`policy`, `actorOf`, `runObject(run)`, the
  run's object stub, and `actorHeaders(actor)`, the headers that make the run object's `actorOf`
  see the actor), the run directory serves the explorer and the engine API (`federatedEngineApi`)
  on `…/connect` over hibernating WebSockets: the calls spanning runs from its own storage, a
  run's calls forwarded to its object (`runObjectApi`). There is no engine bus across objects: a
  run object tells the directory its run changed (`POST …/changed`), gathered over `notifyMs`
  (100 ms) and always before its event ends, and the explorer re-reads at its own pace
  (`refreshMs`). The host forwards the directory's `webSocketMessage` and `webSocketClose`.
- **Restart from here across objects** (`debug/restart-across.ts`): an alternative is a branch of
  its original's run repository, and a run object holds one run, so the alternative's object
  (`POST …/<alt>/restart`, the request in `x-restart`, no body) fetches a copy of the original from
  the original's object itself (`fetchRunCopy`: `POST …/<run>/bundle` as the same actor,
  `run.restore`: its repository as one git bundle and its run folder's working files, the log
  since its last commit), never from its caller (a restart with a body is refused,
  statewalker-fsm#387). It unbundles it under the original's id beside its own run, then makes the
  alternative as one engine does. The copy is streamed both ways (statewalker-fsm#388): each
  working file is read as the body is sent and written as it arrives; only the bundle is held
  whole, once on each side. So a restart's memory follows the run repository's packed size, not
  its files': restarting from a run with 8 files of 16 MiB took workerd +174 MiB of resident memory
  (+973 MiB before), and from `APP_SCALE`'s 100,000-entry history +169 MiB, in 2.7 s (local
  workerd, both objects in one process: the explorer app's `test/scale/restart.scale.ts`, which
  left with the app, statewalker/statewalker-fsm#470).
  A run whose packed repository nears the 128 MB of an object cannot be restarted in another. The
  copy is only the base of the alternative's history: the object
  advances the alternative alone, also when it loads again (it keeps its own run's id at
  `/object/run`). Everything that can refuse a restart is checked before the copy is fetched, a
  copy a refused restart wrote is removed, and two restarts into one alternative's id at once
  are refused but one. The run directory's API does this for `restartFrom`
  (`restartAcrossObjects`). `…/bundle` and `…/restart` are calls between objects: a host routes
  neither from outside (the apps' run-objects host routed only `…/connect`).
  The original's object also serves its run repository over git protocol v2 at `…/<run>/git/…`
  (`run-git-route.ts`, statewalker-fsm#490): upload-pack only (no push, no protocol v0), shallow
  fetches, the `blob:none` filter and objects by id, checked for `run.restore` as `…/bundle` is,
  the run's branch served as `main`. An archived run's object refuses it (409
  `ArchivedRunError`), and its run is copied from its bundle. It is a call between objects too.
  Restart from here copies the original over it, shallowly (`durable-object/restart-shallow.ts`,
  statewalker-fsm#491; ADR `docs/adr/2026-12-21-restart-across-objects-shallow-fetch.md`): the
  point resolved on the original's side (`GET …/<run>/point?at=`: the step, the head, the parent
  commit, how far down main it is, the LFS objects the head's and the parent's trees and the
  writes up to the step name), main fetched down to the parent without blobs, one prefetch of the
  head's and the parent's blobs, then the LFS objects and the working files (`…/<run>/bundle` with
  `x-copy: {"bundle": false, "lfs": […]}`) and main's head checked out. The restart's requests
  between objects do not grow with the history. The original stays the copy's promisor remote:
  what the copy lacks is fetched when read, as the alternative's owner. An absent LFS object fails
  the restart (`MissingLfsObjectError`), never an empty file. An archived original is copied from
  its bundle; `RunObjectOptions.restartCopy` can ask the bundle copy too.
  The alternative's object then completes the copy in the background (statewalker-fsm#492,
  `adapters/vcs/backfill.ts`): each alarm recomputes what is absent and makes one fetch from the
  original, at most a slice (`COPY_SLICE` in `durable-object/copy-slice.ts`: about 8 MiB, or 64
  commits deepened): the commits below the shallow boundary, the sizes of absent blobs (git v2
  `object-info`), some blobs, or some LFS objects (`…/<run>/lfs`, then `…/<run>/bundle` with
  `x-copy: {"bundle": false, "lfs": […], "working": false}`). The next alarm comes at once while
  there is more, after `retryMs` when the original is unreachable (the copy keeps its promisor
  remote). Once nothing is absent, the shallow state and the promisor remote go. Until then the
  alternative's archive is refused (`ArchiveRefusedError`).
  Until then, a read below the branch point fetches from the original (statewalker-fsm#494): a
  restore asks the commit's run record, snapshots and what its caller will read
  (`RestoreOptions.also`; `readFile` passes its file) in one batch (`RunRepositoryReader.prefetch`),
  and the commits below the boundary come once, with their whole ancestry. An unreachable original
  is `OriginalUnreachableError` (a `PromisorFetchError` naming the original's git route), and an
  absent LFS object `MissingLfsObjectError`: never a history or a file that looks empty.
- **The archive store** (statewalker-fsm#451; `durable-object/archive-store.ts`): `RunObjectOptions.archive`
  and `EngineObjectOptions.archive` give the object's history its archive store, which the
  history's `archive` and `reload` use. `objectArchive()` keeps the archive in a folder of the object's own
  SQLite store (`/archive`, outside the run store's layout), so a local workerd archives with no
  cloud account. It frees the run's repository, not the object's storage. `r2ArchiveStore(bucket,
  { prefix?, partSize? })` keeps it in an R2 bucket binding: a key per file, and a write of more
  than one part as a multipart upload, one part (8 MiB by default, 5 MiB at least) in memory at a
  time. `folderArchiveStore(files, folder)` is any files' folder as an archive store. The apps'
  workerd hosts gave their objects an archive store: their `ARCHIVE` bucket when it is bound, and
  otherwise each object's own storage. Nothing archives a run by itself: a run is archived when
  its history's `archive` is called. Without an archive store, `archive` and `reload` are refused.
- **The original waits for its incomplete alternatives** (statewalker-fsm#493;
  `durable-object/dependents.ts`, `dependents-record.ts`): an alternative restarted from a run
  into another object that still reads the run's history lazily is in the run's dependents
  record, in the original's object (one file per alternative, outside the run folder). The
  alternative's object calls `begin` before its restart fetches the original and `complete` once
  its copy holds the whole history, or when the restart failed (`withDependent`), through
  `dependentsClient` (`PUT`/`DELETE …/<run>/dependents/<alt>`, `run.restore` on the original).
  While the record is not empty, the run's archive is refused with `IncompleteAlternativesError`,
  which names them; while an archive is under way, a begin is refused (`BeginRefusedError`).
  Before it refuses, the original asks each alternative's object whether it still reads the run's
  history (`readsClient`, `GET …/<alt>/reads/<run>`, as the run's owner with `run.read` on it;
  statewalker-fsm#499): it does while its restart is under way and while it holds the
  alternative beside the original's copy still fetched shallowly (`readsOriginal`). One that
  does not (it never started, its restart died, its copy is whole though its completion was lost
  (statewalker-fsm#513), or it was archived) loses its entry; one that cannot be asked keeps it. A
  begin from an archived original records nothing and answers `archived`: the restart takes the
  archive's bundle copy. The history takes the guard as its `dependents` option
  (`DependentsGuard`); without it, a run waits for none.
- **Hibernating WebSockets** (`hibernatingConnections`): a socket carries channels through
  webrun-rpc's multiplexer, as the Node connectors do. `a2ui:<run>` (this object's run only) is an
  A2UI profile connection as the socket's actor, and `api` goes to the host's `api` handler (it is
  refused without one). Each socket's attachment keeps the actor, the open channels and each A2UI
  client's `hello` with the surfaces it holds. When an evicted object is created again, it rebuilds
  each socket's connection and replays the channel's `open` and the `hello`. The A2UI server
  resumes the client and re-sends the surfaces it holds as they are now; the client sees no close.
  A socket whose attachment is missing, too large (the runtime's limit is 16 KiB) or from an
  unknown version is closed with 1012, and its client reconnects with `hello`.
- **When an object hibernates:** only when it is idle. While a handler, an exit or a cleanup
  runs, the loaded worker holds stubs into the object, so the object stays in memory; they are
  released once the call returned. Forms and actions hold nothing (`ctx.form` and `ctx.action`
  answer in the loaded worker from the visit's form data sent with each call): a run whose visits
  wait (for a job run elsewhere, a person, the clock) is idle.
- **Jobs run elsewhere** (`job-runner.ts`, decision 11 of statewalker-root#687): a long job must not
  run inline (the object could not hibernate). `RunObjectOptions.jobs` takes the host's executors;
  `runnerExecutor(send)` hands a job to a runner (its handle `runner`), and a `JobRunner` object
  runs it from its alarm and posts the result to `POST …/<run>/deliver` (`run.change`), where
  `engine.deliverJob` records it once. The run's object, evicted meanwhile, is created again by the
  delivery and resumes the run first. A run's lease is held by the run object itself, not its
  state, so a runtime that creates a new object over the same state (CellB's hibernation) takes
  the run over (statewalker-fsm#114).

### The engine object

**`EngineObject`** is one Durable Object hosting a **whole engine**: every run of a tenant (or a
user) in its own SQLite store, its timers on its one alarm, processes through the Worker Loader
from the bundles it holds (statewalker/statewalker-root#768): with every run in one engine,
sub-processes, Restart from here and the Start of a definition stay local. It gives up what the run
objects give, a run scaled and isolated apart from the others: one object's thread, CPU and storage
serve the whole tenant. The explorer and debugger apps' default workerd host was the run objects
(statewalker/statewalker-fsm#392); the engine object was their second shape, for a single-tenant
deployment and CellB.

```ts
export class FsmEngine {
  constructor(ctx, env) {
    this.engine = new EngineObject(ctx, { actor, policy, loader: env.LOADER, actorOf, bundles });
  }
  fetch(request) { return this.engine.fetch(request); }
  alarm() { return this.engine.alarm(); }
  webSocketMessage(ws, message) { return this.engine.webSocketMessage(ws, message); }
  webSocketClose(ws) { return this.engine.webSocketClose(ws); }
  webSocketError(ws) { return this.engine.webSocketClose(ws); }
}
```

Its `fetch` serves `…/connect` (a hibernating WebSocket, as `actorOf(request)`) with every channel
of a connection: `explorer`, `debugger:run:<run>`, `debugger:process:<name>`, `a2ui:<run>` (with
the run's file transfers) and `api`. Whenever it is created it publishes `bundles()` and resumes the
runs left running (debug's `hostEngine`, the browser host's set-up too), then takes over the
WebSockets that outlived its earlier instance. Each event ends once the engine has been quiet for
`quietFor` ms, and carries at most one slice of its runs (`EVENT_SLICE`), as the run object's do. The apps' second workerd host
was such a class, the app's build and the engine file beside it.

**Tests:** `pnpm test:workerd` runs the port suites of these adapters, a FilesApi contract and
every engine scenario (scale `CI_SCALE`, each in its own Durable Object, on the SQLite store, processes
through the Worker Loader), the run objects and the engine object in workerd: Vitest in Node starts the test worker
(`test/workerd/worker.ts`, bundled with esbuild) through Miniflare, with the build's bundler
served from Node (esbuild cannot run in workerd). CI runs it on pull requests touching the engine
(`.github/workflows/engine-workerd.yml`).

## The CLI agent adapter

`cliAdapter` (node entry) runs a coding agent's command line for each call:

```ts
import { cliAdapter } from "@statewalker/fsm.process/node";

const agents = createAgents({
  adapters: {
    claude: cliAdapter("claude"),
    codex: cliAdapter({ preset: "codex", env: { CODEX_HOME: "/srv/codex" } }),
    mine: cliAdapter({ cmd: ["my-agent", ["--model", "{model}"], "{promptFile}"] }),
  },
});
```

- **The command** is a `cmd:` template: argv, or a string split on spaces. Placeholders fill one
  argument each: `{prompt}`, `{promptFile}`, `{system}`, `{systemFile}`, `{model}`, `{dir}`,
  `{mcpUrl}`, `{mcpConfigFile}` (Claude's format), `{outputsSchema}`, `{outputsSchemaFile}`,
  `{allowedTools}` (`mcp__fsm__<tool>` for the served tools, then `ownTools`, comma-separated),
  `{ownTools}` (the state's own tools alone, comma-separated, empty for none). A
  nested array is a group, dropped when one of its placeholders has no value. Without a
  `{system}` placeholder, the system prompt opens the prompt.
- **The prompt** goes by file (`{promptFile}`) or on stdin (`stdin: true`). It ends with how to
  give the outputs.
- **The directory**: the agent runs in a temporary copy of `call.files`. When it exits with code 0,
  the files it added, changed or removed are written back through `call.files`, so the engine
  keeps the declared outputs and commits them with the step. An aborted call writes nothing back.
- **Tools over MCP**: for the length of the call, the call's tools and `submit_outputs` are served
  as the MCP server `fsm` (Streamable HTTP on 127.0.0.1, JSON responses, a bearer token). The
  agent gets `FSM_MCP_URL`, `FSM_MCP_TOKEN` and `FSM_AGENT_DIR` in its environment.
- **The outputs** are the latest `submit_outputs` call's input that matches the declared outputs. A
  later call that is invalid or empty does not replace it, and the agent is told why a call was
  refused. Without a valid call that has values: the CLI's own structured output (the preset
  parser's) when valid and not empty, else the last call's input, else the CLI's output, else `{}`.
- **Events**: stdout lines through the preset's parser (each line is text by default); the
  served tool calls are reported by the adapter.
- **Ending**: a non-zero exit fails the call with the tail of stderr. The call's signal kills the
  agent's process group (SIGTERM, then SIGKILL after `killGrace`, 3 s); processes it leaves
  running when it exits are sent SIGTERM.

| Preset | Command |
|---|---|
| `claude` | `claude -p --output-format stream-json --verbose --no-session-persistence --mcp-config {mcpConfigFile} --strict-mcp-config --tools {ownTools} --allowedTools {allowedTools} --permission-mode dontAsk [--model] [--append-system-prompt] --json-schema {outputsSchema}`, prompt on stdin, `MCP_TOOL_TIMEOUT` of a day |
| `codex` | `codex exec --json --skip-git-repo-check --ephemeral --sandbox workspace-write -C {dir} [-m] --output-schema {outputsSchemaFile}`, `approval_policy="never"`, the `fsm` server by `-c mcp_servers.fsm.*` (`url`, `bearer_token_env_var`, `tool_timeout_sec`, `default_tools_approval_mode="approve"`), prompt on stdin (`-`) |

The names agents depend on (the server `fsm`, `submit_outputs`, the `FSM_*` variables, the
placeholders, the MCP configuration's shape) have one definition, `src/node/cli-agent/contract.ts`
(exported from the node entry); everything else imports them.

Tests drive the adapter with a fake agent program (`scripts/fake-agent.mjs`) and the
presets' parsers with recorded line shapes; no test calls a model.

## View objects (`@statewalker/webrun-views`)

The view objects (`ViewObject`, `defineViewType`), the hub that holds them (`ViewHub`), the A2UI
profile they are served through, and the server and client over a port (`serve`, `ClientStub`)
are `@statewalker/webrun-views` (statewalker/statewalker-root#800), which replaced the local copy
of statewalker-shared's `shared-views` that `src/view-objects` held (statewalker/statewalker-fsm#200).
The engine's modules import it by that name, and the main entry does not re-export it: an app
imports the view objects from `@statewalker/webrun-views` and their React renderer from
`@statewalker/webrun-views-react`, which draws them with shadcn/ui.
Changes to the view layer are made in statewalker/webrun-views.

## Sources in tests

The tests and the type checker read every workspace package (`@statewalker/fsm`,
`@statewalker/fsm-validator`) from its sources through the `source` export condition:
`vitest.workspace-sources.ts` at the repository root, merged into each Vitest config, and
`customConditions` in `tsconfig.json`. So `pnpm test` and `pnpm typecheck` run in a fresh checkout
without building them first, and never against a stale `dist`.
