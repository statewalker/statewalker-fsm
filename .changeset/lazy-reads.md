---
"@statewalker/fsm.process": minor
---

Lazy reads of an alternative's absent history (statewalker-fsm#494): a restore below the branch point fetches the commit's run record, snapshots and what its caller will read in one batch (`RestoreOptions.also`, `RunRepositoryReader.prefetch`; `readFile` passes its file), instead of one round trip per file. An unreachable original raises `OriginalUnreachableError` (a `PromisorFetchError` naming the original's git route); the walk reports it once vcs-core passes such errors through commit loads (statewalker/webrun-vcs#972).
