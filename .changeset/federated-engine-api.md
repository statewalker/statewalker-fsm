---
"@statewalker/fsm-process.core": minor
---

The engine API spanning objects (statewalker/statewalker-root#770): `federatedEngineApi` (debug) answers the engine API over a run directory and one object per run. The directory answers what spans runs (`publish`, `processes`, a published process's `definition`, `runs`, where a running run is live); every call about one run goes to the engine API of the object holding it; `start` names the new run before its object starts it; a Debug session's id is `<run>:<session>` (`federatedSession`, `sessionOf`); Restart from here goes to the host's `restart`. The conformance suite runs the engine-API scenarios over a federation in one process (`ScenarioHost.federated`). `mountedRunStore` moves to core (the durable-object entry still exports it).
