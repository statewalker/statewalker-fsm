---
"@statewalker/fsm-process.core": minor
---

Run commits a chart asks for (statewalker-fsm#381): a declared file with `"commit": "on-write"` makes the next step of its instance a run commit whenever the file changed, so each of its versions gets its own commit; a state with `"commit": "on-exit"` makes the step that leaves it a run commit. The requests of one step make one commit; a chart that declares neither commits as before. New build rule R1 checks the values; the step and `instance.ended` events carry `commit: true` when asked (not logged).
