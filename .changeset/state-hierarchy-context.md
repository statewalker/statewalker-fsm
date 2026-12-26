---
"@statewalker/fsm.process": minor
---

State hierarchies carry information both ways (docs/authoring.md, "State hierarchies").
- **Down.** An agent call's prompt has a "Where this state sits" section before its inputs: the process (the root's description and outcome), then each composite above the state with its description and outcome, and the inputs a composite declares (inherited: values and presence shown, unless the state declares them itself). A spawned child's prompt also names the parent's process and the state that spawned it, worked out from the child's parent reference and the parent's pinned chart (`AgentVisit.spawnedBy`, `SpawnOrigin`).
- **Up.** A composite's `outputs` are the contract of what its substates produce. New build rule O1 (an error): each output a composite (or the root) declares is declared, `set`, assigned or written by a state inside it. At run time, a leaf's proposal that leaves a composite (the root too) fails the `outputs` check when one of the composite's required outputs is absent, as a leaf's missing outputs do.
- `stateChainOf` and `statePathOf` are exported from the core.
