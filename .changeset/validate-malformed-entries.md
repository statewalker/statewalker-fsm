---
"@statewalker/fsm.process": patch
---

`validate` no longer crashes on a malformed chart entry (#434): a `null` (or a non-object) in a state's `inputs`/`outputs` lists, an entry without its `name` or `path`, a `states` or `transitions` that is not a list, or a malformed entry in one (which crashed the continuation check), is now an F2 error naming the process, the state and the entry.
