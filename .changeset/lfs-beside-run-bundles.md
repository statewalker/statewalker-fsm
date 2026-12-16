---
"@statewalker/fsm.process": minor
---

Run bundles carry their LFS objects beside the pack, streamed, never as git blobs (statewalker/statewalker-fsm#411). `RunVcs.bundle` resolves to `{ bundle, lfs }`, where `lfs` yields `{ oid, size, content }` read from the LFS store. `unbundle(files, dir, bundle, lfs)` puts each object into the LFS store as it comes, hashed on the way. Bundling no longer adds blobs to the run repository.

The archive stores the objects one file each in `archiveLfsFolder(run)`, recorded in the index entry as `archived.lfs`, so the archive file stays a plain git bundle. A run copy carries them as `{"lfs": <oid>}` records between the bundle and the working files.

Bundles and archives written before this change carry their LFS objects as `refs/lfs/<oid>` blobs and still load. The scale test archives, reloads and copies 48 MiB of LFS files within 24 MiB.
