---
"@statewalker/fsm.process": minor
---

Restart from here across objects copies the original shallowly (statewalker-fsm#491; ADR `docs/adr/2026-12-21-restart-across-objects-shallow-fetch.md`). The alternative's object resolves the point on the original's side (`…/<run>/point`), fetches main over the git route down to the parent commit without blobs, prefetches the head's and the parent's blobs in one batch, takes the LFS objects the restart reads and the working files (`…/<run>/bundle` with `x-copy`), and checks out main's head. The copy keeps the original as its promisor remote in `.git/config` (`partial-copy.ts`): what it lacks is fetched when read, as the alternative's owner (`VcsOptions.remoteFetch`). The restart's requests between objects do not grow with the history. An absent LFS object now fails a read (`MissingLfsObjectError`) instead of reading as an empty file. An archived original is copied from its bundle, and `RunObjectOptions.restartCopy` can ask the bundle copy.
