---
"@statewalker/fsm-process.core": patch
---

The debugger's panels no longer wait for the timeline (statewalker/statewalker-fsm#246): a
refresh writes the history, the run tree, the chart and the other panels, then reads the timeline
apart and writes it when it is read (one read at a time, once more if asked meanwhile). On a
first open of a run of 1,000,000 entries the history shows in 0.4 s instead of 3.7 s; the
timeline's first fold still takes its time.
