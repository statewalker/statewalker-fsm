---
"@statewalker/fsm-process.core": patch
---

An isolating loader's worker loads its bundle within the larger of the calls' wall budget and `LOAD_WALL_FLOOR_MS` (10 s), not the calls' budget alone: under a small wall budget (200 ms) a cold worker on a busy machine was stopped while loading, and the wall-budget scenarios failed intermittently in Chromium (statewalker/statewalker-fsm#211).
