---
"@statewalker/fsm.process": minor
---

`ctx.step` in handlers run in another isolate: the Worker Loader on workerd and the isolated pool's
worker threads and Web Workers (statewalker/statewalker-fsm#474).
- The step runtime runs next to the code, generated from its own source. The engine serves it the
  visit's journal, its clock, its `step` timer's waits and the visit's abort, over the handler's
  host calls (`core/step-host.ts`).
- An event a step takes stays in the instance's step journal until the save that records it, so
  the take and its record are written together.
- A handler that only waits in its steps rests. Its call runs no wall budget meanwhile (its CPU is
  still counted), each stretch of work after a rest has the whole budget again, and its worker
  leaves the pool's count.
