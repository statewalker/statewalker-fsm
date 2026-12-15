---
"@statewalker/fsm-process.core": patch
---

The CLI from source (`scripts/cli.mjs`, `bundleCli`) writes each bundle to a file of its own and
renames it into place, so calls made at once never run a file another is still writing
(statewalker/statewalker-fsm#303). A hosted run's `settle` no longer counts a long quiet as a wait
while a job is at work (an agent call): `fsm-process run` with an ended stdin waits for the call
instead of quitting with the run still running (#301); `run` takes `--idle` too.
