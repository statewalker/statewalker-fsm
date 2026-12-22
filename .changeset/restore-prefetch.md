---
"@statewalker/fsm.process": patch
---

A restore at a stamp below an alternative's branch point fetches what it reads: inside a migration's act, at the act's end commit (with the files the caller asked for), in one batch; the blobs of large snapshot data in one more batch; never the snapshots of instances restored from a checkpoint (statewalker-fsm#521).
