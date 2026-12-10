---
"@statewalker/fsm-process.core": minor
---

The engine API's `restartFrom` takes an optional `jobs` option, the per-kind job copy policy of the
alternative (`recorded` copies the original's job outcomes, `live`, the default, runs a job again
unless its outcome was recorded before the point). `JobBranchPolicy` and its validator
`jobBranchPolicy` are its one definition, shared with the history's `AlternativeOptions.jobs`
(statewalker/statewalker-fsm#160).
