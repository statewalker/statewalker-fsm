---
"@statewalker/fsm.process": patch
---

An engine built for a target below ES2018 is refused, naming the floor, when it makes the source it ships to isolates (#423): before, such a build failed inside a run with "__spreadProps is not defined". Such a build still imports and builds process code (the trigger helpers have no spread): the shim's source is made on use, so only loading a process into an isolate refuses; the `/durable-object` entry, whose `SHIM` export is the shim's source, refuses as it loads.
