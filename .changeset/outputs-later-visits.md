---
"@statewalker/fsm-process.core": patch
---

The `outputs` step check no longer fails loops (#304): a state's first visit in an instance must change each required declared output, as before, while a later visit only needs it present; a variable the trigger's proposal assigns counts as produced even when its value is unchanged.
