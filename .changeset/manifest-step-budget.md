---
"@statewalker/fsm.process": minor
---

A process lowers the step budget of its own calls in `process.json`: `limits.stepWallMs` and `limits.stepCpuMs` (statewalker-fsm#190), whole numbers of milliseconds. The lower of the host's (`budget`) and the process's applies; a manifest never raises it, and a resource the host's loader does not enforce stays unenforced. A manifest's limits are read through one reader (`manifestLimits`); validate reports a value that is not a positive integer (F1).
