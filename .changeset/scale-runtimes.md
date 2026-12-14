---
"@statewalker/fsm-process.core": minor
---

The scale sweeps per runtime (statewalker/statewalker-root#773): `RUNTIME_SCALE_SWEEPS` (each runtime's sweeps, 10x past its `SCALE_TARGETS`, from `scaleSweepsTo`), `RUNTIME_LIMITS` and `RuntimeLimits` (the limits a runtime enforces in production but not where it is measured: workerd's CPU time per event and isolate memory), and `overLimits` in the conformance entry, which judges a point that completed against them.
