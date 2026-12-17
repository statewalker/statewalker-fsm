---
"@statewalker/fsm.process": minor
---

An alternative is archived (#458). Its bundle holds its branch alone, as `main`, with the history it shares with its original, so it reloads on its own as a repository of its own. The LFS objects of the shared repository go beside the bundle. Once the bundle is stored, the alternative's link and branch leave the original's repository. An original is refused only while an alternative linked to its repository is in the run store. `RunVcs.unlink` (optional) unlinks a linked worktree, and `RunVcs.bundle` of a linked worktree writes its branch alone. On the Durable Object hosts, a run object removes the copy of an original kept beside its own run once that run is archived. Restart from here of an archived original works across run objects: the original's object serves its archived bundle as the copy, and the original stays archived (`RunBundler.archive`). In one engine it is refused with `ArchivedRunError`: reload the original first.
