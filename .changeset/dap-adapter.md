---
"@statewalker/fsm.process-dap": minor
---

A new package: a Debug Adapter Protocol adapter over the FSM process engine API
(statewalker-root#646), so VS Code and the other DAP clients debug process runs. Instances are
threads, active states stack frames, variables and state data scopes; function breakpoints name
the engine's state, event, spawn and check breakpoints, data breakpoints watch a variable, and
`stepBack`/`reverseContinue` move a Debug session's cursor through the history. `launch` starts a
run paused in a Node host over a home (building the library when given); `attach` reaches a run of
an engine server over its WebSocket, or opens a stopped run of a home. The stdio adapter is the bin
`fsm-process-dap`; custom requests `fsm/runControl`, `fsm/history`, `fsm/cursor` and `fsm/force`
carry what DAP lacks.
