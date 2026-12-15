---
"@statewalker/fsm-process.core": minor
---

Restart from here across objects (statewalker/statewalker-root#770): the original's run object copies the run (`POST …/<run>/bundle`, `run.restore`: its repository as one git bundle, `RunVcs.bundle`, and its working files) and the alternative's object (`POST …/<alt>/restart`) unbundles it beside its own run and makes the alternative there (`bundleRun`, `restartFromBundle`, `restartAcross` in debug; `restartAcrossObjects` for the run directory's API). A run object holding an alternative keeps the copy of its original and advances only the alternative. The conformance suite's federation restarts the same way, and the Restart-from-here scenarios pass on it.
