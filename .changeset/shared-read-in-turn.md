---
"@statewalker/fsm-process.core": patch
---

A read of the run's shared data gives a file's content with its own version: reads now run in turn
with the versioned writes. On a slow store (the Node run store, on disk) a write that ended while a
read was reading lent its new version to the old content, and a later write on that version
overwrote the newer content (statewalker/statewalker-fsm#173).
