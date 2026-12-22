---
"@statewalker/fsm.process": minor
---

An alternative restarted shallowly completes its copy of the original in the background, in paced alarm slices (statewalker-fsm#492). Each alarm recomputes what is absent and makes one fetch, of at most a slice (`COPY_SLICE`: about 8 MiB, or 64 commits deepened): the commits below the shallow boundary, the sizes of absent blobs (git v2 `object-info`, now advertised by the git route), some blobs, or some LFS objects (`…/<run>/lfs`, and `…/<run>/bundle` with `"working": false`). The next alarm comes at once while there is more, and after `retryMs` when the original is unreachable; the copy keeps its promisor remote until nothing is absent. Then its shallow state and promisor remote go. An alternative whose copy is incomplete refuses its archive. The alarm clock gains `wakeAt`, and `RunObjectOptions` gains `copySlice`.
