---
"@statewalker/fsm.process": minor
---

A table leaf without a handler declares its entry in the chart: form texts from the run's data
(`${<cel>}` in an ask's message and field descriptions, `defaults` as CEL), a declarative `spawn`
(one child per item of `forEach`, with `key`, `parameters`, `skipIf` and `into`) joined by the
table's rules, and declarative `write`s of instance files or shared data. Expressions read the
run's shared data as `shared["<path>"]`, and compose text with `join`, `slug` and `sortBy`.
Validation (E1, B2) checks them. The Newsletter example has no process code.
