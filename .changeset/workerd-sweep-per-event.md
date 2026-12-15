---
"@statewalker/fsm-process.core": patch
---

The scale harness runs under a pacer when its host gives one (`ScaleHost.pacer`, passed to every
engine of `setup`), and a point's `ShapeMeasures` carry `events` and `eventCpuMs` where the host
spread its run over events. `overLimits` judges such a point by its largest event, and the sweep's
table shows both (statewalker/statewalker-fsm#295).
