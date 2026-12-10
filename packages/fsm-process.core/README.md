# @statewalker/fsm-process.core

The FSM process engine: it builds and runs **processes** written as folders of a **process
library**. Specified in
[statewalker-root#650](https://github.com/statewalker/statewalker-root/issues/650); terms are those
of statewalker-fsm's `GLOSSARY.md` (on the `protos` branch). The package is **private** until the
engine's first release; what it holds so far is the `definitions` module and the package's
foundations.

## Entries

| Entry | Holds | Runs on |
|---|---|---|
| `@statewalker/fsm-process.core` | the portable engine (today: `definitions`) | every runtime, no `node:` imports |
| `@statewalker/fsm-process.core/node` | `nodeBundler()` (native esbuild), `readLibrary(dir)` | Node |
| `@statewalker/fsm-process.core/conformance` | `scenarios`: runner-neutral engine scenarios | every runtime; no test framework |

A host runs the conformance suite with its own runner, passing its ports:

```ts
import { scenarios } from "@statewalker/fsm-process.core/conformance";
for (const s of scenarios) test(s.name, () => s.run({ bundler }));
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
