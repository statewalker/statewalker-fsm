---
"@statewalker/fsm.process": minor
---

Declarative events tables: a leaf may list its events in the chart (`events: [{ event, when,
message?, reason?, set? }]`, CEL expressions through `@marcbachmann/cel-js`) instead of exporting a
trigger. The engine's built-in table trigger fires the first event whose condition holds, reading
`vars`, `params`, `outputs`, `files`, `forms`, `children`, `state` and the chart's `constants`,
with `normalize`, `containsLoose`, `parse`, `lines`, `hasHeading` and `trim`. An agent state's
`event` output becomes an enum of the table's events, and `rounds: { max, onExhausted }` sends the
agent back with the rule's message until its rounds are spent; a form state without a handler
opens its asks. `validate` type-checks every expression (rule E1), and P1, P2 and P10 read the
table. The Proposal example has no process code.
