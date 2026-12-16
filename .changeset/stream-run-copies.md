---
"@statewalker/fsm.process": minor
---

Restart from here across run objects streams the run copy (statewalker/statewalker-fsm#388): `RunCopy.working` is an async iterable of files whose bytes are read as the copy is sent (`bundleRun`) and written as they arrive (`restartFromBundle`); `encodeRunCopy` returns a `ReadableStream` and `decodeRunCopy` reads one (a new framed format: the bundle, then each file's bytes in frames). Only the git bundle is held whole, once on each side: restarting from a run with 128 MiB of files took workerd +174 MiB of resident memory instead of +973 MiB.
