---
"@statewalker/fsm-process.core": patch
---

A run's commits sum up the instances that ended (statewalker/statewalker-fsm#247): one file per
run commit where instances ended, `ended/<commit stamp>.jsonl` in the run folder (a new stored
format, `history/ended-instances.ts`; path in `core/layout.ts`), each instance with its status and
last logged stamp. A whole-run restore reads them, so the debugger's first history window and
timeline skip the logs of instances that ended before the window. Runs committed before have none:
nothing is assumed of them.
