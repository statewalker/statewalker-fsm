---
"@statewalker/fsm-process.core": patch
---

An agent call that produces none of its state's outputs, when every one is `required: false`, is a failed step check `agent` (the state sends `failed`) instead of leaving the state waiting forever (#317).
