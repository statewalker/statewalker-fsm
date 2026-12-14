---
"@statewalker/fsm-process.core": patch
---

The scale scenario measures its answers phase apart from the root's loop
(statewalker/statewalker-fsm#199). The phase used to end with `history.settled`, which waited for the
root's whole loop that the last answer sets off: about 99% of the "answers" time was the loop. It
now ends at the root's step out of `Spread`.
- `ScaleMeasures.phaseWork` counts the work of each phase (`spread`, `reload`, `answers`, `loop`).
- `answerMs` (wall time per answer, a warning) and `answersCpuMs` (gated) come with the new
  `SCALE_BUDGETS.answerMs` and `answersCpuMs`.
- The answers phase's work is gated against the new `SCALE_ANSWERS_WORK_BUDGETS`.
- The new `overScaleWork` names every work budget exceeded, the whole run's and the answers phase's.
