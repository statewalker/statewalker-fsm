---
"@statewalker/fsm.process": patch
---

An agent block's `timeout` takes a duration (`"10m"`, `"1h30m"`), as a leaf's `timeout` and `after` timers do, through the same parser (#438): before, a string was silently ignored and the call ran without a timeout. A number stays milliseconds. New `validate` rule A5 refuses any other value.
