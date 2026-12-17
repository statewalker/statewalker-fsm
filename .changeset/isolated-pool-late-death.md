---
"@statewalker/fsm.process": patch
---

The isolated loader's pool runs a call once more, on another worker, when its worker died before
taking the call up (statewalker/statewalker-fsm#467). A worker that died while idle (an uncaught
error an earlier call left behind) is seen dead only once its error reaches the main thread: on a
busy machine, the next call could be lent to it first and failed with the earlier call's error.
The worker now says `took` before any of a call runs. The pool decides only once every message
of the dead worker is in (`IsolateWorker.onExit`; Node's `exit` comes after its ports drain), so
a call that ran is never run again. A runtime without `onExit` (Web Workers) does not run calls
again. A call stopped by the step budget is not run again either.
