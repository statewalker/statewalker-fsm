---
"@statewalker/fsm.process": patch
---

Restart from here across objects ships a run's working files once (statewalker/statewalker-fsm#489). `bundleRun` now leaves out of the copy every working file that the bundle's head commit holds as it is: the unbundle checks that commit out. The copy carries only what the commit does not hold, such as the log and checkpoints written since it and the records kept beside the run. An LFS file is compared by its size and SHA-256 against its pointer, so its object is never read; a small file is compared byte by byte, streamed. The copy's format (`encodeRunCopy`/`decodeRunCopy`) is unchanged.
