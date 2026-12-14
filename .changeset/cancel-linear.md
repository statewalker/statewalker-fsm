---
"@statewalker/fsm-process.core": patch
---

Cancelling a run with many waiting sub-processes is linear in its instances
(statewalker/statewalker-fsm#271): whether a run waits for an answer (`RunData.hasOpenRequest()`,
new) is kept as its data changes instead of copying every record of the run on each data change
and commit, and a child's cancel while the root runs is a checkpoint, committed with the next run
commit, instead of a run commit that rewrote the run's instances tree once per child.
