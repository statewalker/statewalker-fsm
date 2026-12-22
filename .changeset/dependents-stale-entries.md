---
"@statewalker/fsm.process": patch
---

A stale entry of an original's dependents record no longer holds its archive for good (statewalker/statewalker-fsm#499). Before the archive is refused, the original's object asks each alternative its record names whether it still reads the run's history (`GET …/<alt>/reads/<original>`, as the run's owner, `run.read` on it). An alternative that never started, whose restart died, whose copy is whole though its completion was lost (statewalker/statewalker-fsm#513), or that was archived loses its entry. One still restarting, or holding its original's copy still fetched shallowly, keeps it, as does one that cannot be asked. A run named `reads` or `dependents` keeps its own routes. The record's stored format is unchanged.
