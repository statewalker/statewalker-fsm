---
"@statewalker/fsm-process.core": minor
---

The explorer's projection is exported as plain functions over an actor's engine API (statewalker/statewalker-root#784):
- `readLibrary`, `readRuns` (with `floorAfter` for `more`), `readRun` and `openRequests`: what each surface holds;
- `startForm` and `parametersFrom`: the Start form's drafts and the typed parameters read from them;
- `endRun`: cancel and terminate;
- `cursorOf`, `newestFirst` and `runInstanceOf`.

A host with view objects of its own (the platform's FSM fragment) calls these functions instead of copying the explorer. `createExplorer` uses them and behaves as before.
