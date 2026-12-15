---
"@statewalker/fsm-process.core": patch
---

`readLibrary` (and so `fsm-process validate` and `build`) skips every folder whose name starts with `.`, as it skipped `node_modules`: a run home kept in the library (`--home procs/.home`) is no longer read as a process (#302).
