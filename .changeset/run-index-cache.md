---
"@statewalker/fsm-process.core": patch
---

The history keeps the run index in memory (statewalker/statewalker-fsm#231): `history.runs()` reads
every index entry on its first ask, then only the entries this history rewrote or removed, and,
with `runIndex.revalidate` (on by default), those another writer of the store added, changed or
removed, found with one list of the index. The explorer's refresh no longer reads one file per run.
