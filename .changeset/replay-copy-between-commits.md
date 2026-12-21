---
"@statewalker/fsm.process": minor
---

The replay-everything mode copies the run store between the history's commits (statewalker/statewalker-fsm#476). On a store whose calls yield, the copy was listed while a commit out of the engine's gate (a terminate's) was being written: it held the new head without the objects written after their folder was listed, and its reload failed with `UnknownLayoutError: run r1 has layout undefined`. The repository itself was whole: a commit stores its objects before it moves the branch.
- **New:** `History.betweenCommits(run, task)` runs `task` once the run commits and working checkpoints under way are written, and before any queued meanwhile.
- `Replay.attach` takes the engine's `history`.
