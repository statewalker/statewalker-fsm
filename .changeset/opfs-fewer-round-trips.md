---
"@statewalker/fsm.process": patch
---

The OPFS run store makes fewer round trips to the browser process (statewalker/statewalker-fsm#484). The scale scenario at `CI_SCALE / 10` runs about 20% faster under load and about 7% faster idle. The on-disk layout is unchanged.
- **New files** are written in a Worker through a sync access handle (one asynchronous call instead of a writable stream's three), still to a hidden sibling moved into place. `createExclusive` checks the path once, just before that move, under its Web Lock (native `move()` overwrites a file, so the check stays).
- **`move` of a file whose handle is cached** is the native `move()` alone. The old lookups run only when it fails. A file just created or moved keeps its handle.
- **`read` reuses the `File` an `exists` or `stats` just took** of the same file (once, within 250 ms), instead of taking another. A rewrite, move-over or removal since makes it fail and the read looks again. The store's own changes drop it.
- A lookup that finds nothing no longer scans the whole handle cache.
