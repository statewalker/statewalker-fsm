---
"@statewalker/fsm.process": minor
---

A process lowers the step budget of its own calls in `process.json`: `limits.stepWall` and `limits.stepCpu` (statewalker-fsm#190), each a whole number of milliseconds or a duration (`200ms`, `2s`). The lower of the host's (`budget`) and the process's applies; a manifest never raises it, and a resource the host's loader does not enforce stays unenforced. `limits.exitTimeout` takes a duration too. All three are read through one parser (`timeLimitMs`, up to 2^31−1 ms) and one reader of the manifest's limits (`manifestLimits`); validate reports a bad value (F1).
