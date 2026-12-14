---
"@statewalker/fsm-process.core": patch
---

A checkpoint writes `run.json` only when a field other than its `stamp` changed
(statewalker-fsm#265): rewritten at every leaf entry with its `pinned` closure, it made a run's
write traffic grow as the square of its depth (19.9 MB of `run.json` at depth 300, now 44 KB).
Its `stamp` may be older than the checkpoint's; restores take the latest of it and the snapshots'.
