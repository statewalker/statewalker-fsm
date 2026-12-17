---
"@statewalker/fsm.process": minor
---

The Durable Object hosts take an archive store (#451): `RunObjectOptions.archive` and `EngineObjectOptions.archive` give the object's history the store its `archive` and `reload` use. The store is one of two kinds. `objectArchive()` is a folder of the object's own SQLite store, so a local workerd archives with no cloud account. `r2ArchiveStore(bucket)` is an R2 bucket binding: a write of more than one part streams through a multipart upload, holding one part (8 MiB by default) in memory. `folderArchiveStore(files, folder)` makes a store of any files' folder. The apps' workerd hosts give their objects an archive store: their `ARCHIVE` R2 bucket when it is bound, and otherwise each object's own storage. Nothing archives a run by itself: a run is archived when its history's `archive` is called.
