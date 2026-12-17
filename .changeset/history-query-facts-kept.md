---
"@statewalker/fsm.process": patch
---

History queries keep each run's facts (statewalker/statewalker-fsm#348): `api.query` no longer reads
and derives the run's whole history on each query. The engine API keeps a `HistoryFactFold` per
run (only the tables the named queries read, and each entry's stamp) and folds on from its last
entry; a run that ended is read once. The folds kept stay within a budget of entries across runs
(`createEngineApi({ queryFacts: { entries } })`, `QUERY_FACTS_ENTRIES`; `queryFactEntries` of
50,000 in `DURABLE_OBJECT_MEMORY_PROFILE`). A query's database holds only the tables it reads
(`NAMED_QUERY_TABLES`), so `maxFacts` counts those. `queryFacts` runs a named query over a fold;
`historyFacts` and `queryHistory` give what they gave.
