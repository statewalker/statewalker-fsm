---
"@statewalker/fsm-process.core": patch
---

A run's files stream through the run store in 256 KiB extents (statewalker/statewalker-fsm#227): a handler's file is written, logged, committed and read back without being copied whole. The commit streams a large file into its LFS object and skips an object that is already stored. The SQL store writes the chunks it is given without copying them whole. A long log entry (a large file's text) is written as a chunk of its own.
