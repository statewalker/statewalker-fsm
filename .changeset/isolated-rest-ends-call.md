---
"@statewalker/fsm.process": minor
---

A handler run in another isolate (the isolated pool, the Worker Loader) whose rest in its steps
outlasts its wall budget now ends its call, and runs again from its step journal once the wait wakes
(statewalker-fsm#482). Work the code ran beside a step wait it did not await no longer escapes the
wall budget or the pool's size. A rest no longer stops the wall budget. A rest that ends within the
budget keeps its call and worker. The rule is in `core/call-rests.ts` (`callWall`,
`CallSuspendedError`).
