---
"@statewalker/fsm-process.core": patch
---

The scale harness measures operations at scale (statewalker/statewalker-root#772): `runOperations`
prepares a shape of the harness (`prepareShape`, now shared with `runShape`) and runs a group of
operations on it, each measured on its own and checked: reload, cancel and terminate a live tree,
history paging and a full read, restore at an old step (time travel), archive and reload, Restart
from here, and migrating every run to a changed process. The sizes are in `core/budgets.ts`
(`SCALE_OPERATION_SWEEPS`, 10x past the Node targets; `CI_SCALE_OPERATION_SWEEPS`, under 1 s each
in CI). `pnpm scale:sweep <group>` or `--operations` runs them and tables each operation
(`operationsReport`). The conformance `setup` takes an `archive` store.
