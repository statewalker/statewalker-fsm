---
"@statewalker/fsm-process.core": minor
---

The run directory serves the explorer over the run objects (statewalker/statewalker-root#770). A `RunObject` has the engine API of its one run (`run.api`), served on `POST …/<run>/api` (`run-calls.ts`: `serveRunCall`, `runObjectApi`, errors thrown again with their names, `watch` as NDJSON lines). Given `RunDirectoryOptions`, the `RunDirectory` serves the explorer and the engine API spanning the run objects (`federatedEngineApi`) on `…/connect` over hibernating WebSockets. There is no engine bus across objects: a run object tells the directory its run changed (`POST …/changed`), gathered over `notifyMs` and before its event ends, and the explorer re-reads at its own pace. The explorer takes a `policy` and `changed()` where it has no engine (`EXPLORER_EVENTS` lists the events that refresh it).
