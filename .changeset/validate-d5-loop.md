---
"@statewalker/fsm.process": patch
---

`fsm-process validate` no longer warns (D5) about a composite whose own states go round (draft, review, draft again): it is a stage of the process, whatever data crosses it.
