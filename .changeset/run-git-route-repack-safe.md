---
"@statewalker/fsm.process": patch
---

The git route's upload-pack finds the objects a concurrent repack moved into a new pack (statewalker-fsm#505): it opens the run repository as a bundle does, through one repack-safe reader whose history, and vcs-transport's pack export over it, read through the retrying object kernel.
