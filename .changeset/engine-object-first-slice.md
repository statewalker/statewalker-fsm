---
"@statewalker/fsm.process": patch
---

An engine object loaded again opens no more runs in its first event than a slice holds
(statewalker-fsm#533): it began opening them before that event began its slice, so one open came on
top of it.
