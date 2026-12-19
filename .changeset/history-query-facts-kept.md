---
"@statewalker/fsm.process": patch
---

History queries keep each run's facts (statewalker/statewalker-fsm#348): `api.query` no longer reads
and derives the run's whole history on each query. The engine API keeps a `HistoryFactFold` per
run (only the tables the named queries read, each entry's stamp and the variables' values) and
folds on from its last entry; a run that ended is read once more when first found ended, then
never. The folds kept stay within a budget of their estimated bytes across runs
(`createEngineApi({ queryFacts: { bytes } })`, `QUERY_FACTS_BYTES`; `queryFactBytes` of 20 MiB in
`DURABLE_OBJECT_MEMORY_PROFILE`). A query's database holds only the tables it reads
(`NAMED_QUERY_TABLES`), so `maxFacts` counts those. `queryFacts` runs a named query over a fold;
`historyFacts` and `queryHistory` give what they gave.
