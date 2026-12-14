---
"@statewalker/fsm-process.core": patch
---

A handler's write that lands after the history dropped the run's recording (every instance ended,
the write was in flight when its visit was cancelled) is committed (statewalker/statewalker-fsm#291):
the history goes on from the run as stored, so the write's entry is stamped after the run's last
one and the run repository's head covers it.
