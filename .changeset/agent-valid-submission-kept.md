---
"@statewalker/fsm.process": patch
---

The CLI agent adapter keeps the latest `submit_outputs` call that matches the state's declared outputs: a later empty or invalid call no longer replaces a valid one, and the agent is told why its call was refused. The CLI's own structured output is used only when valid and no valid `submit_outputs` call was made.

An empty `submit_outputs` call no longer wins over the agent's own final output either.
