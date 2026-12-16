---
"@statewalker/fsm.process": patch
---

An engine built for a target below ES2018 is refused, naming the floor, when it makes the source it ships to isolates and process code (#423): before, such a build failed inside a run with "__spreadProps is not defined". The isolate shim's source is now made on use, so importing the engine never throws.
