---
"@statewalker/fsm-process.core": minor
---

`EngineObject` in the durable-object entry: one Durable Object hosting a whole engine, every run of a tenant, serving the explorer, the debugger, each run's views (with file transfers) and the engine API over hibernating WebSockets (statewalker/statewalker-root#768). It is what the apps connect to on workerd. `hostEngine` (debug) is the set-up every single-engine host shares (the engine API with leased starts and resumes, the library published, the runs left running resumed); the browser host now uses it.
