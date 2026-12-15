---
"@statewalker/fsm-process.core": patch
---

History queries (statewalker/statewalker-root#647): a run's history as Datalog facts
(`historyFacts`), the named queries `alive`, `visits` and `lastWrite` (`queryHistory`), and
`api.query` on the engine API, within history query limits (`HISTORY_QUERY_LIMITS`, a host's
`queryLimits`, narrowed per query). The Datalog engine is a local copy of
`@statewalker/webrun-datalog` (`src/datalog`) until that package is published.
