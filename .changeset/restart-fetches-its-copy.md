---
"@statewalker/fsm.process": minor
---

Restart from here across run objects: the alternative's object fetches its original's run copy from the original's object itself (`fetchRunCopy`, through `RunObjectOptions.federation`), so the alternative's history is never what a caller of `…/<alt>/restart` sends; a restart carrying a body is refused (statewalker/statewalker-fsm#387). `restartFromBundle` takes a `copyOf(actor, run)` in place of the copy, `restartAcrossObjects` sends the restart request only, and `restartAcross` is gone. Two restarts into one alternative's id at once: the second is refused before it writes.
