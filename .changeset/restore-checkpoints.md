---
"@statewalker/fsm-process.core": patch
---

A restore at a stamp starts from the nearest snapshot checkpoint (statewalker/statewalker-fsm#245):
while it folds an instance's log from the last run commit, it keeps the instance's snapshot and
logged files every `restoreCheckpoints` entries (1,000, a `createHistory` option) in memory
(`history/restore-checkpoints.ts`); a later restore from the same commit starts there. Stepping
back in a run of 1,000,000 entries: the first step still folds from the commit (about 4 s on
Node), every later step or step forward about 20 ms instead of 4 s. Nothing is stored.
