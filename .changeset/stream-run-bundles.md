---
"@statewalker/fsm.process": minor
---

Run bundles stream (statewalker/statewalker-fsm#410): `RunVcs.bundle` gives the bundle as an `AsyncIterable<Uint8Array>` (refs and objects fixed when it resolves, header and pack written as it is read) and `unbundle` takes one, its pack going into the repository as it comes. The archive writes the bundle into the archive store as it is made and checks the stored length without reading it back; reload streams the archive file into `unbundle`; a run copy (`RunCopy.bundle`) carries the bundle in frames (`{"bundle":"frames"}`; a copy in the earlier length-prefixed form still reads). A 100 MiB run repository is archived, reloaded and copied within 24 MiB (`pnpm test:scale`). LFS objects still ride in the pack (statewalker/statewalker-fsm#411).
