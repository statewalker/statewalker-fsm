---
"@statewalker/fsm-process.core": patch
---

The debugger and the explorer no longer reload back to back while a run moves
(statewalker/statewalker-fsm#250). A live run's changes refresh a debugger connection at most once
`liveRefreshMs` after its last reload ended (`createDebuggerViews` option, 100 ms), and the engine's
events refresh the explorer at most once per `refreshMs` after its last reads ended (`createExplorer`
option, 100 ms): the first change at once, those after it together. Refreshes a person asks for are not delayed. On OPFS the reloads were
about half of a run's time (24 sub-processes: 1.9 s to 1.4 s until the debugger shows them done).
