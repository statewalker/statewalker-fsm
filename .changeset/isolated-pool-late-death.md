---
"@statewalker/fsm.process": patch
---

The isolated loader's pool runs a call once more, on another worker, when its worker died before
sending anything back for it (statewalker/statewalker-fsm#467). A worker that died while idle (an
uncaught error an earlier call left behind) is seen dead only once its error reaches the main
thread: on a busy machine, the next call could be lent to it first and failed with the earlier
call's error. A call stopped by the step budget is not run again. A call that kills its worker
itself kills the second worker too, and then fails.
