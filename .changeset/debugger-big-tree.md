---
"@statewalker/fsm-process.core": patch
---

The debugger's first open of a run with many sub-processes (statewalker/statewalker-fsm#247): a
restore reads its instances 32 at once; the history learns which instances ended (and when) from
its whole-run restores as well as its pages (`history.endedInstances`), and the timeline folds only
the instances open at its window's first stamp; the timeline reuses the window an ended run's
history window computed; the Node run store states a listed file only when its size or time is
read.
