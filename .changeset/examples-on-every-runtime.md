---
"@statewalker/fsm-process.core": minor
"@statewalker/fsm-process.view.react": minor
---

The example processes run in the explorer and the debugger on every runtime (statewalker/statewalker-root#768).
- **Scripted stand-ins through isolating loaders**: the Worker Loader's, worker threads' and Web Workers' loaded modules expose `scripted` (they were empty): the stand-in runs in the loaded worker (the shim's `standIn`), reaching its call's tools and files in the engine, its events coming back when it ends. Agent states play their stand-ins on workerd.
- **`EngineObject`** takes `agents`, as the browser and Node hosts do.
- **The debugger's Start of a definition** takes its parameters: the toolbar model of a definition carries `parameters` (its schema); view.react's toolbar shows an input per parameter, Start once the required ones are given.
