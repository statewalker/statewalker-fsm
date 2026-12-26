Read `direction`, `grillingDecisions`, `openQuestions`, `stillBlocking` and `documentChanges` with `read_data`.

Write `grillingMessage` for the maintainer: what is established, which documents changed, what is still open, and whether the earlier direction still stands or they must choose the outcome. Post nothing on the item.

Return the variable `event`, one of:

- `stands`: `stillBlocking` is empty and nothing decided speaks against the earlier direction.
- `choiceDue`: in every other case: something still blocks, or something decided speaks against the earlier direction.
