---
"@statewalker/fsm-process.core": patch
---

A Debug session's refresh no longer reads the run's whole history (statewalker/statewalker-fsm#235).
`historyWindow` reads its page only: after a stamp (`history.page`), or, following the run, the
last page read backwards (`history.lastPage`, `history.entriesBefore`). `timeline` folds the
window's entries from the visits open at its first stamp, which the engine API's visit index
(`createVisitIndex`) keeps per instance, with a checkpoint every 1,000 entries. A visit still
active at the window's last entry has no end in the timeline (it used to read ahead to find it).
