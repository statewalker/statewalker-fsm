---
"@statewalker/fsm-process.core": patch
---

Two `validate` warnings for agent states. A1 now asks for `Write` when a state has file outputs: listing only `Bash`, `Edit` or `MultiEdit` warns too (#333; `FILE_WRITING_TOOLS` becomes `FILE_WRITING_TOOL` and `INDIRECT_WRITING_TOOLS`). New A2: an agent state that declares as an output a variable its own trigger assigns (a loop counter, a flag) warns, since the agent can write it and a guard on it may never pass (#324).
