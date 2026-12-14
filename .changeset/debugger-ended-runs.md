---
"@statewalker/fsm-process.core": patch
---

The debugger computes what it shows of an ended run once (statewalker/statewalker-fsm#236): the
engine API keeps, per run's last commit, the run's instances restored at its end or at a cursor,
its history windows and its timelines (`createEndedRuns`, `restoredRuns`), for the 32 asked for
last. An expand or a pick on an ended run reads no snapshot and no log again. `instances` and the
session views hand out copies. `sessionReader` takes the restores instead of the history.
