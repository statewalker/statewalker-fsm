---
"@statewalker/fsm": patch
---

`setProcessTracer`'s disposer now stops every state it traced, the active ones included, not only
the states created after the call. `setStateTracer` returns a disposer. `getPrinter(state)` no
longer looks up a per-state printer that nothing could set: it returns the process's printer.
