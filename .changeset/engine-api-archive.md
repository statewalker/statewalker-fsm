---
"@statewalker/fsm.process": minor
---

The engine API archives and reloads runs (#451): `archive(actor, run)` sends an ended run to the host's archive store, and `reload(actor, run)` brings it back. Both are allowed by the new policy act `run.archive`. `RunInfo.archived` says where an archived run's bundle is. The run directory's API spanning objects forwards both to the run's object. A run object takes its run back on a reload, also when it was created again while the run was archived. `EngineApiOptions.archiveChanged` tells a host of each archive and reload. Over the run objects' wire, `ArchivedRunError` and `ArchiveRefusedError` answer 409.
