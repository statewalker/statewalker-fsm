---
"@statewalker/fsm-process.core": patch
---

The scale scenario's gate checks what does not depend on a CI runner's latency
(statewalker/statewalker-fsm#195):
- **Work:** `runScale` counts the scenario's work (run-store calls and bytes, handler calls,
  trigger evaluations: `ScaleMeasures.work`, `conformance/scale-work.ts`). The counts are the same
  on every runner and are gated against the new `SCALE_WORK_BUDGETS`.
- **CPU time:** when the host gives `ScenarioHost.cpuTime`, `runScale` measures the CPU time of the
  scenario and of the reload, gated against the new `SCALE_BUDGETS.cpuMs` and `reloadCpuMs`.

`overBudget` now checks CPU, the next page and the work. Wall `totalMs` and `reloadMs` are
reported by the new `wallWarnings`, not gated.
