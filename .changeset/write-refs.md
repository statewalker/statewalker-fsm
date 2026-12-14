---
"@statewalker/fsm-process.core": minor
---

A large file's write is logged by reference (statewalker/statewalker-fsm#227, run layout 3): above 1 MiB, the `write` entry holds the content's SHA-256 and size (`ref`, `size`) in place of `content`, and the content is stored once as the run's LFS object, which the commit reuses. Reading a page of history no longer parses the files' text. Restore, `openFile` with `?at=` and `History.writeContent` resolve the reference. `RunRepository` gains `storeObject` and `openObject`. Runs of layouts 1 and 2 still read, line by line; a resumed run goes on in layout 3, as #243 does for layout 2.
