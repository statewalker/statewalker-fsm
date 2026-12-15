---
"@statewalker/fsm-process.core": minor
---

The explorer and the debugger over one Durable Object per run (statewalker/statewalker-root#770). `engine.json` may name where a run's own WebSocket is (`runs`, a path with `{run}`), and the WebSocket connection then opens one per run for its views and its debugger. A `RunObject` serves its run's debugger (`debugger:run:<run>`, read-only once the run ended) and its views with their file transfers, takes `agents` and `debugger` options, and with `federation` its debugger works over the engine API spanning the run objects (Start and Restart from here in objects of their own). The `RunDirectory` publishes the host's `bundles` at start and serves a definition's debugger (`debugger:process:<name>`). The apps' end-to-end suites run on `workerd-runs`, the apps' workerd host of run objects.
