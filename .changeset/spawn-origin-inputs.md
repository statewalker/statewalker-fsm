---
"@statewalker/fsm.process": minor
---

A spawned child's agent prompts show the inputs its spawning state declares in the parent (its
own and its ancestors', as the parent's agent there sees them) with their values at spawn time,
under "Started by its state …". The child keeps them as a snapshot (`spawnInputs` on its start
entry and snapshot, `SpawnOrigin.inputs`), so a restart shows the same values. Names the child
receives as parameters, or declares itself, are left out; a value's JSON past 2,000 characters
is cut with a note; the parent's declared files are named only. Read-only context: the child's
triggers and tables still see only its parameters.
