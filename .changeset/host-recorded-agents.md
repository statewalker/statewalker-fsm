---
"@statewalker/fsm-process.core": minor
---

`createNodeHost` gives its `agents` factory a second argument, `{ recorded }`: an adapter that
replays the recorded calls of the run an alternative branched from. Registered as `recorded`
(the CLI's agents do), Restart from here works for runs with agent states on a Node host; before,
the alternative was refused because no `recorded` adapter was registered (#356).
