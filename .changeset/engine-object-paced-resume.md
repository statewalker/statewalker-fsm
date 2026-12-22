---
"@statewalker/fsm.process": patch
---

An engine object loaded again opens its running runs over its events, not all in its first
(statewalker-fsm#522): it lists them at start and opens them once it is ready, each admitted by
its pacer as one commit, so a spent slice goes on at the next alarm. A request naming a run not yet
opened (an engine API call, a run's views or debugger) opens it first. `hostEngine` takes
`resume: false` for such a host; debug's `resumeLater` and `resumingApi` do the opening.
