---
"@statewalker/fsm.process": minor
---

The git layer takes webrun-vcs's `MemoryProfile` whole (statewalker-fsm#412). `VcsMemoryProfile` is webrun-vcs's `MemoryProfile` plus `deltaSearch`, and `webrunVcs({ memory })` passes it to every repository it opens (`createGitFilesBackend({ memory })`, the git route's included), to the packs it writes and to a bundle's import. A pack the git route serves is still written under vcs-transport's own limits (statewalker/webrun-vcs#976). `DURABLE_OBJECT_MEMORY_PROFILE.vcs` is webrun-vcs's `SMALL_HOST_MEMORY_PROFILE`: on Durable Objects the pack set's delta-base cache drops from 96 MiB to 16 MiB and keeps no base over that, and objects are held whole up to 32 MiB. The webrun-vcs packages move to vcs-core 0.19, vcs-store-files 0.20, vcs-commands 0.23, vcs-transport 0.22 and vcs-transport-lfs 0.16.
