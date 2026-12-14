---
"@statewalker/fsm-process.core": patch
---

Archiving a run searches deltas only between the versions of each path (statewalker/statewalker-fsm#230).
Git's name hash put every log chunk side by side, and the bundle's delta search spent most of an
archive comparing chunks that are no base for each other. Each blob now carries its whole path's
hash, and a path with one version is not searched. The bundle stays a git bundle v2 that native git
reads; it is written several times faster and comes out smaller. The scale harness reports the
archive's and the reload's store work apart.
