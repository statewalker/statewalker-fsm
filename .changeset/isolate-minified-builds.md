---
"@statewalker/fsm.process": patch
---

Isolated stand-ins work when the engine is built with kept names and minified (`wrangler deploy --minify`, #368): the functions the isolate's worker module takes from the engine's source no longer contain a construct a build wraps in its renamed `__name` helper, and the shim's stand-in for that helper is gone. A test builds the engine with kept names, kept names and minify, minify alone, and lowered to ES2019, and runs stand-ins, triggers, local context answers and the trigger helpers through each.
