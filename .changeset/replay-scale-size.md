---
"@statewalker/fsm-process.core": patch
---

The scale scenario in the replay-everything mode runs at its own size, `REPLAY_SCALE_SIZE` (5 children, 1 waiting, 50 entries; `scaleSizeOf`), below `CI_SCALE`'s floors: it reloads the run twice at every checkpoint, and took over the CI test budget in workerd (statewalker/statewalker-root#773).
