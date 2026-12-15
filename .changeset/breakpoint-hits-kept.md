---
"@statewalker/fsm-process.core": patch
"@statewalker/fsm-process.dap": patch
---

Setting a run's breakpoints again keeps the hits of the ones it keeps unchanged
(statewalker-fsm#352). `setBreakpoints` replaces the list as before, but a breakpoint given again
with the same id, kind, scope, filter, condition and hit condition keeps its hit count and its
condition's last error (enabling or disabling it too), so one debugger's edit no longer resets
another's counts, and a hit condition such as `== 3` stops where it should. The DAP adapter keeps
each unchanged breakpoint's id when the IDE sends its list again, so its own counts carry over too.
