---
"@statewalker/fsm-process.core": patch
---

The scale scenario's continuation completes after one loop visit (statewalker/statewalker-fsm#259): its `Loop` writes what the run's did not, so the declared output changes, and its check shows the continuation's `reasons`. Its replay-mode size (`REPLAY_SCALE_SIZE`) drops to one loop visit, 25 entries.
