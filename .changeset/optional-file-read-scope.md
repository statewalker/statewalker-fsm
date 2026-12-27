---
"@statewalker/fsm.process": patch
---

The data-scope checks count a leaf's optional file read, as they do its optional variable read: a file one step writes and another may read is no longer reported as used by one step only (D2).
