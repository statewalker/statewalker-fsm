---
"@statewalker/fsm-process.core": minor
---

Migrating runs to a changed process (statewalker/statewalker-root#663): migration steps in a
process folder (`migrations/<from>-<to>.json`, with an optional pure `migrate` in
`<from>-<to>.ts`, build rule M1), the engine API's `dryRunMigration` and `migrate` (`run.migrate`,
served over webrun-rpc), the ladder (steps, an approved agent-written script, the automatic remap,
checks), one `migrate` history entry per instance with a run commit, and `Engine.release(run)`
for a run at rest.
