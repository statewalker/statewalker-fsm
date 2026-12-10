# @statewalker/fsm-process.core

The FSM process engine: it builds and runs **processes** written as folders of a **process
library**. Specified in
[statewalker-root#650](https://github.com/statewalker/statewalker-root/issues/650); terms are those
of statewalker-fsm's `GLOSSARY.md` (on the `protos` branch). The package is **private** until the
engine's first release. What it holds so far: the `definitions` module (build and load), `core`
and `history` running a code-only process to its end, and run repositories on webrun-vcs
(`adapters/vcs`) with restore at any stamp and resume.

## Entries

| Entry | Holds | Runs on |
|---|---|---|
| `@statewalker/fsm-process.core` | the portable engine and its portable adapters | every runtime, no `node:` imports |
| `@statewalker/fsm-process.core/node` | `nodeBundler()` (native esbuild), `readLibrary(dir)` | Node |
| `@statewalker/fsm-process.core/conformance` | `scenarios` (engine scenarios) and one port suite per port | every runtime; no test framework |

A host runs the conformance suite with its own runner, passing its ports:

```ts
import { scenarios } from "@statewalker/fsm-process.core/conformance";
for (const s of scenarios) test(s.name, () => s.run({ bundler, runStore: () => myRunStore() }));
// and each adapter against its port's suite: clockSuite, accessPolicySuite, processLoaderSuite, runStoreSuite
```

## Modules

`src/` is split into modules (`definitions`, `core`, `history`, `hitl`, `agents`, `debug`,
`views`, `adapters/vcs`, `adapters/wire`, the `node` and `conformance` entries). Each imports
another only through its `index.ts`, along the graph in [`modules.json`](modules.json), which also
lists each module's npm dependencies. `test/module-graph.test.ts` reads every import and fails on
anything the manifest does not list. Only `src/node` may import `node:*` (also enforced by Biome's
`noNodejsModules`).

## The process format

A library holds one folder per process, `<Name>/`:

| File | What it is |
|---|---|
| `process.json` | the manifest: `name` (the folder's), integer `version`, `description`, `parameters` (a JSON Schema of `type: "object"`), optional `bundleFormat` and lower `limits` |
| `process.fsm.json` | the chart: states with `transitions`, `states`, `events`, `inputs`, `outputs`, `spawns` |
| `triggers/*.ts` | one trigger per leaf, an export named after the state |
| `handlers/<layer>/*.ts` | state handlers by layer, exports named after states |
| `scripted/*.ts` | scripted stand-ins, exports named after states |
| `prompts/<State>.md`, `prompts/_*.md` | prompts of states, and shared ones |
| `lib/` | the process's own code |

Other files (`examples/`, a `README.md`) are not part of the definition.

**Events** are objects, `{ "description": "…", "label"?, "source"?, "condition"? }`; a bare
sentence is shorthand for `{ "description": sentence }`. **Spawns**: a state lists the processes
it may spawn, `"spawns": ["Child", { "process": "Other", "parameters": { … } }]`; parameters
written in the chart are checked against the child's schema at build time.

Process code imports only its own files and `import type` from `@statewalker/fsm-process.core`.

## Build and load

```ts
import { buildLibrary, bundleFiles, loadBundle } from "@statewalker/fsm-process.core";
import { nodeBundler, readLibrary } from "@statewalker/fsm-process.core/node";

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
| P1–P7 | every leaf has a trigger; only declared events are proposed; names match states; a leaf with a handler or prompt declares outputs; paths stay in the run folder; no engine or package imports; no `node:` imports |
| B1–B4 | spawned processes exist; parameters match the child's schema; no spawn cycles; the code bundles |

A **process bundle** is `process.json` (the manifest plus `bundleFormat`, `hash`, the SHA-256 of
every input file, `spawns`, optional `provenance`), `process.fsm.json` (events normalized to
objects), `prompts/*.md` and `process.js`, one ES module exporting `triggers`, `handlers` by layer
and `scripted`. The **definition hash** is the SHA-256 of the canonical JSON of the manifest
(without `hash` and `provenance`), chart, prompts and module: it changes when any definition file
changes and not otherwise. `loadBundle` checks only a known bundle format, that the chart parses
and that the hash matches.

## Run a process

```ts
import {
  createEngine, createHistory, filesRunStore, importLoader, manualClock, singleUserPolicy,
  webrunVcs,
} from "@statewalker/fsm-process.core";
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

**Core.** Entering a state starts a **visit**: every layer's handler named after the state, then,
for a leaf, its **trigger**. A visit runs detached from the state machine (`@statewalker/fsm`'s
`FsmProcess`), so a long handler never blocks a commit; its `signal` aborts when the state exits
and a returned cleanup runs. Triggers are generators (`yield "done"`, `yield { event, facts }`) or
functions calling `ctx.propose(…)`. Every proposal goes through the **gate**, which commits one at
a time; `run.control` holds, releases, steps and forces (a forced event records its actor). A
proposal of a visit that has ended, or a second one of the same visit, is dropped.

**Step checks** are always on. A leaf's required inputs must exist on entry; at commit, the event
must be declared by the leaf or an ancestor and lead somewhere, and every declared output (not
`required: false`) must have changed during the visit. A handler or trigger that throws fails too.
A failed check commits the engine event `failed` with facts `{ check, message, proposed? }`; the
chart routes it like any event (`["*", "failed", "Failed"]`). An instance that ends on `failed`
ends `failed`.

**State context** (`StateContext`, also `TriggerContext`): `state` (key, path, description,
outcome, inputs, outputs, events), `visit`, `files` (the instance's own files), `variables`,
`signal`, `propose`, `log`, `now`. It never exposes the run or the engine.

**Event bus.** `engine.bus` (typed `EngineEvents`: `instance.started`, `step`, `data.written`,
`instance.ended`, `run.committed`, `proposal.dropped`, `log`) is the only extension point besides layers. `emit` awaits every
listener, so the history is written before the run moves on.

**History.** `createHistory(runStore, { vcs }).extension` writes each instance's entries, stamped
(`20261210T081608123Z-000000`: the UTC time and a counter, unique and ordered across the run), as
JSONL to log chunks, appending each at once: `start`; a `step` per committed event (step 0 enters
the first states; each step lists the states it entered with their visit numbers); a `write` per
file written or removed (its text inline); `end`. Steps and writes carry the variables changed
since the instance's previous entry. A state's visit starts only once the step that entered it is
recorded, so its writes always follow that step. A chunk closes at a run commit, 1 MiB or 10,000
entries. `entries(run, instance, since?, { follow, signal })` reads across chunks, continues right
after `since`, and follows a live instance until its `end` entry.

**Run repository** (layout 1, `core/layout.ts`):

```
/runs/<run>/                    a git repository, written only through webrun-vcs
  run.json                      { layout, run, process, hash, pinned, owner, status, startedAt, endedAt?, stamp }
  instances/<instance>/         `root` for the root instance
    log/<first stamp>.jsonl
    snapshot.json               { instance, process, hash, stamp, step, status, machine: { path, event? }, visits, variables }
    data/…                      the instance's own files
/index/runs/<run>.json          the run index: one small file per run
```

A **run commit** happens at start, after a step that followed data writes, at the next step once
the log timeout (`logTimeout`, 60 s) has passed, and at each instance's end. It rewrites `run.json`
and the changed instances' snapshots, takes their chunks and data, closes the chunks and rewrites
the run's index entry. `adapters/vcs` (`webrunVcs()`) writes it through webrun-vcs's History API:
only the trees on changed paths are rewritten; no index or worktree is written. Its message starts
with the last stamp it covers. Native `git fsck --strict` accepts it.

**Restore and resume.** `history.restore(run, at?)` gives the run at any stamp: the last commit at
or before it, plus the logged entries after it folded in (writes, variables, steps, end). Replay
never runs process code, so recorded values (the time, random numbers, later agent outputs and
answers) come back as they were. `history.resume(run)` continues a stopped run where its history
ends: the engine rebuilds each instance from its snapshot and restarts the visits of its active
states (their handlers run again, as the same visit). A run repository of an unknown layout is
refused (`UnknownLayoutError`). `history.runs({ status?, pinned?, owner? })` lists runs from the
run index.
