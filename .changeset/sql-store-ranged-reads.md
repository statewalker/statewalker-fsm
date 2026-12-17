---
"@statewalker/fsm.process": patch
---

The SQL run store copies out a part of an extent that a ranged read returns, so a reader keeps only the bytes it asked for (#452). The pack window cache keeps 64 KiB reads, and views of 256 KiB extents held four times the bytes it counted. On workerd-runs, Restart from here of a 148 MiB run now leaves 10.6 MiB of ArrayBuffer backing stores live instead of 41.2 MiB, and the cache's 32 MiB limit now bounds them as the run grows.
