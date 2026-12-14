---
"@statewalker/fsm-process.core": patch
---

A history page costs what it holds, not the history's length (statewalker/statewalker-fsm#248).
The history log keeps each instance's chunk names between reads instead of listing its log folder
on every read (a stat per chunk on Node): its writers add the chunks they start, and a reader lists
again only at the end of a log that has not ended, or when a kept chunk reads empty (the run folder
was removed). Reading a whole history page by page no longer grows faster than linearly.
