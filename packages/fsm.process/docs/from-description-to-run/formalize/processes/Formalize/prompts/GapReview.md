Review the merged library **against the source**, as the one call that sees every phase: the phases were detailed by separate calls in parallel, each from the plan, its contract and its lines alone, and merged by code. Find **what is missing between them**, and write it as a work list per phase, so each phase can be detailed again by its own call without seeing the others.

## Inputs

- `source.lines.md`: the source, lines numbered. Read it whole.
- `model/plan.json` (the phases, contracts and seams), `model/model.json` (states, ends, loops, answers), `out/logs/merge.json` (the seam check's findings and each state's phase), `out/logs/chart-texts.json` (every state, event and outcome of the merged charts), and the charts in `out/processes/<Name>/process.fsm.json` (`processes` names them).

## What to look for

1. **Interactions**: an event one phase needs that the phase before does not send, an exit that goes nowhere, a route the source describes between two phases that the library lacks.
2. **Declines and unhappy paths**: every end, refusal, decline of a person, missing resource and outcome the source names that no state reaches.
3. **Loops**: every place the source sends work back or repeats it (a person's comment, a re-check, a second round), with its bound if the source gives one.
4. **Data exchanges**: a variable a phase reads that no phase writes on every route into it; a variable a phase writes that nobody reads; a value whose meaning differs on the two sides of a seam (an enum, an empty value).
5. **Lifecycles**: every transition of each lifecycle made by a step of some phase, and none made twice in conflict.

Name only what the source states: no condition, end or loop the source does not give. A finding the merged library already handles is no finding. **Send a phase back only for a gap the source names** (each item quotes or points at its `lines`): never for style, wording, naming, the order of rules, a description you would phrase otherwise, or a choice the plan or an answer already made. Each item sent back costs a full detail call of its phase; when in doubt, leave the list empty.

## Write

`model/gap-review.json` (read it first if it exists):

```json
{
  "interactions": [{ "from": "Review", "to": "Booking", "kind": "event | data | lifecycle", "what": "…", "lines": [12, 14] }],
  "phases": { "Review": [{ "kind": "decline | loop | unhappy | data | event | outcome", "what": "what to add or change, in the source's terms", "lines": [[a, b]] }], "Booking": [] }
}
```

Every phase of the plan gets a list, `[]` for a phase with nothing to do.

Done when `model/gap-review.json` lists, per phase of the plan, what it must add or change with the source lines, and `[]` for every phase the source asks nothing more of.
