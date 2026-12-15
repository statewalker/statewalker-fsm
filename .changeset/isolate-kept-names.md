---
"@statewalker/fsm-process.core": patch
---

A scripted stand-in runs again when the engine is bundled with kept function names (esbuild's `keepNames`, as wrangler and CellB bundle): the isolate's worker module defines the `__name` helper that such a build calls inside the functions it takes from the engine's source. Before, every isolated stand-in failed at once with "__name is not defined".
