---
"@statewalker/fsm.process": patch
---

Run repositories are repacked (#414): the history packs a run's loose objects (one stored file each, a SQLite row on a Durable Object) every 1,000 commits while it runs and at the commit of its end, with webrun-vcs's streamed repack under the memory profile, so an archived run's bundle reuses stored pack entries. New `createHistory` option `repack` (`{ every, pace }`, or `false`); `RunRepository.repack` and `unpackedCommits`; `Pacer.admit(cost)` counts other work in commits, and the Durable Object hosts admit each repack through their pacer at as many commits as it packs, so a slice's repack has an event of its own.
