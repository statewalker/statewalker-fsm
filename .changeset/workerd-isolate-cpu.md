---
"@statewalker/fsm.process": patch
---

`ShapeMeasures.processCpu` (statewalker/statewalker-fsm#510): where a host splits a process's
CPU by thread (the workerd sweep), `cpuMs` and `eventCpuMs` count the thread that runs the
isolate, and `processCpu` holds the whole process's CPU, V8's helper threads' part of it, and the
whole process's largest event. `sweepReport` tables them beside the isolate's.
