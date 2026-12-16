---
"@statewalker/fsm.process": patch
---

Large files are no longer held whole by Restart from here or by loading a run bundle: the alternative's files are copied, and compared with the original's, as streams (LFS objects by their SHA-256), and a bundle's checkout streams each file from its blob or LFS object. `storeObject` stores a new LFS object through the LFS store's hashing `put` (vcs-transport-lfs 0.15), so a file rewritten while a commit reads it is stored as read, with no retry; an object already stored still costs one read and no write.
