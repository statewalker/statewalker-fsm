---
"@statewalker/fsm-process.core": minor
---

A start checks its parameters against the process's `parameters` schema and fills in the schema's
`default`s (statewalker/statewalker-fsm#218, #309). One function, `startParameters`, does it for
every start: `engine.start` (and so the engine API, the CLI, the explorer, the debugger and the
Durable Object), a spawn's step check and its child's creation, and the build's rule B2. **Behaviour
change:** a run whose parameters do not match the schema (a required one missing, a wrong type, an
undeclared one where `additionalProperties` is false) used to start and is now refused with a
`ParametersError` (`process`, `problems`); a Durable Object answers it with 400. A run or a child
started without a parameter that has a `default` now has that variable. A continuation is not
checked: it carries its run's variables over.
