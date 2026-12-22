---
"@statewalker/fsm.process": patch
---

`AgentCall` carries the reason its prompt shows as a field (#417): `previousReason` on a revisit, `enteredReason` on a first visit, set exactly when the prompt has the block, so stand-ins and adapters no longer parse the prompt's heading. Isolated stand-ins receive them too. DocSection's stand-in reads the field.
