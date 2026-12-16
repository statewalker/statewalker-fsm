---
"@statewalker/fsm.process": patch
---

A state entered for the first time by a step with a reason now gets it (#342): `ctx.enteredReason`, and a "Why the process came here" section in an agent state's prompt. A later visit keeps getting `ctx.previousReason`. First-visit reasons are kept in the same per-state `reasons` of snapshots and history, so stored runs stay readable. Isolated handlers (Worker Loader) now get both reasons in their context too.
