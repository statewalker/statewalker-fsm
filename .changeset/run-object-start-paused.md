---
"@statewalker/fsm-process.core": minor
---

A run object starts its run paused (statewalker/statewalker-root#770): `POST …/<run>/start` takes `paused` (which needs `run.control` too), and starts the run through the object's engine API, as the engine API's `start` with `paused` does across objects: the debugger's Start of a definition on run objects.
