---
"@statewalker/fsm-process.core": patch
---

Instance paths have one owner (statewalker/statewalker-fsm#179): `core/layout.ts` exports
`ROOT_INSTANCE`, `childInstancePath`, `instanceDepth` and `isWithinInstance`, and the engine, the
history and the debugger build and compare instance ids through them; `SURFACE_ROOT` (hitl) names
the A2UI root component's id. The format guard now also fails on a `root` literal or a hand-built
child id outside the owner. No behaviour or stored format changes.
