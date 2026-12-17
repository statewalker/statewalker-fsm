---
"@statewalker/fsm.process": patch
---

Run repositories are repacked (#414): the history packs a run's loose objects (one stored file each, a SQLite row on a Durable Object) every 1,000 commits while it runs and at the commit of its end (from 1,000 loose objects: a short run's few stay loose), streamed through webrun-vcs's `writePack` into the pack set under the memory profile, its delta search between the versions of a path, so an archived run's bundle reuses stored pack entries. A repack lists the loose objects and reads only the loose commits and trees for their paths, never the whole history, and packs at most 25,000. New `createHistory` option `repack` (`{ every, objects, atEnd, pace, onError }`, or `false`); `RunRepository.repack({ maxObjects, admit })` and `looseObjects`; `Pacer.admit(cost)` counts other work in commits, and a new slice begins only the work it holds. The Durable Object hosts admit each repack through their pacer, so a slice's repack has an event of its own.
