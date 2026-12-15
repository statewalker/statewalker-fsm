---
"@statewalker/fsm-process.core": minor
---

A long run spreads over a Durable Object's events (statewalker/statewalker-fsm#226):
- `EngineObject` and `RunObject` carry one slice of a run per event (`EVENT_SLICE`: 1,000 commits or 10 s, whichever first; the objects' `slice` option). Once a slice is spent, the run waits, the object asks for its alarm now, and the alarm's event begins the next slice. An object loaded again in between resumes the run from its storage.
- New in the core: `Pacer`, which an engine takes as its `pacer` option, and before which every run's gate commits.
- New in the alarm clock: `wakeSoon()`, which shares the object's one alarm with the engine's timers.

A run of 104,770 history entries on workerd now takes 8 events of at most 9.6 s of CPU each, within the 30 s per event.
