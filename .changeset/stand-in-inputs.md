---
"@statewalker/fsm-process.core": patch
---

A scripted stand-in reads its state's declared input variables from `call.inputs` (new on every agent call, #312). Reading a name the state does not declare still gives `undefined`, and now leaves a warning in the call's events (in the engine's isolate and in an isolated stand-in's worker); the build warns about it too (P9).
