---
"@statewalker/fsm-process.core": patch
---

A trigger's read of a file below a watched `file:` or `shared:` key (`d.get("shared:/gate/a.json")` with `watch: ["shared:/gate"]`) now throws `read of … outside the declared watches`, as with `shared:/gate/*`, instead of giving `undefined` silently: that file was never read for the trigger (#335). Paths below a watched `var:` key are read as before.
