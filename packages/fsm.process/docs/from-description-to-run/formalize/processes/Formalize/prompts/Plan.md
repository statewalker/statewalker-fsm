Plan the library **top-down**: first the clear **workflows** and **lifecycles** of the source, what each becomes and how they interact; then the **phases** they become, each with its exits, the **data contracts** between them and the **seams**. Do not design the states inside the phases: one call per phase details each, in parallel, from your plan, its contract and only its lines of the source.

## Inputs

- `source.lines.md`: the source, its lines numbered.
- `model/model.json`: the inventory (`inventory`: items and processes), Cast (`cast.roles`), the states, ends and loops (`states`), data (`data`: parameters, variables, files), outside systems (`outside`) and the owner's answers (`answers`: follow them).
- `model/plan.json`, on a later visit: your last plan; change only what the reason names.

## Workflows and lifecycles

- A **workflow** is a sequence of steps someone drives to an end (handling one request, writing one section): its `purpose` (imperative), the `entity` it works on, its `driver` (the role that moves it on), its `ends`, and what it `becomes` (`root`, `composite` or `child`: a child for work per item or several things at once).
- A **lifecycle** is the states one entity goes through (a request's status, an issue's labels): its `entity`, its `states`, and each `transition` with `drivenBy: { phase, step, event }` (the phase and the source's step whose outcome is the transition) or `outside: "<who>"`. A lifecycle has a `driver` (the workflow or phase whose steps make its transitions); one that no step of this run moves is **data** (`"becomes": "data"`): the run only reads and writes it, never a process of forms that change nothing. Otherwise it `becomes` `tracked` (its `variable`: the variable holding its state, which the steps driving it write and the phases read; the merge checks a driving step writes it), `composite` or `child`.
- A lifecycle whose transitions are exactly the one workflow's route (the request's status is only where the handling stands) **is** that workflow: no lifecycle of its own, `tracked` or not. List a lifecycle only when its states differ from the steps (several steps keep one status, a status changes outside the run, another workflow reads it).

**Short form**: a source with one entity, one driver and one workflow (a single request's approval) needs one workflow, no lifecycle, one phase holding every state, no contract variables and no seams. Write that and stop: the check then skips the gap review, which has no interaction between phases to find.

## Phases

- A phase is one goal of the source, with an **outcome** (a fact a rule can check at its exit), worded as the state it leaves the entity in; `kind` `composite` (or `child`).
- A **small exit interface**: few `exits`, each `{ event, meaning, to }` one fact the next phase or the root acts on differently. `failed`, `checkFailed`, `timedOut`, `childFailed` are the engine's: leave them out of exits and ends.
- **One phase** when the library is small (one workflow of a handful of states, as a single request's approval; about eight states or fewer in all): then the phase is the whole library, detailed in one call, never split into phases for their own sake. **Never one phase of more than about twelve states**: a root of many leaves and no composite is flat (the check refuses a merged root of more than twelve leaves with no composite and sends the plan back), so a long source is split into phases by the data their states share.
- **Each phase names its shared cells and its outputs**: `cells`, the variables and files two or more of its states use (what the phase hides; the merge declares them on the phase's composite), and `outputs`, what it hands on. A phase whose `cells` would be empty shares nothing: merge it into the neighbour that uses its data. A stage of a phase likewise names its `shares`.
- Every state of `model/model.json`'s `states.states` belongs to exactly one phase (`states`: their ids), every `step`, `decision`, `wait` and `end` item too (`items`). Give each phase its `sourceLines` (ranges of `source.lines.md`), so its detail call reads only those, its `roles` (each a role of `cast.roles`, named as the Cast names it: never join two roles into one, `on-call engineer / backup engineer`; a step done by whichever of two people acted names both roles and records who in a variable), and its `stages`: each stage the source names or numbers inside the phase, `{ name, lines, states, shares }`, `shares` the variables and files two or more of its states use. A stage becomes a composite only when what its states share inside outweighs what crosses it (read from outside or written up): one sharing none, or sharing fewer cells than half of what crosses it, stays flat (D5).
- Loops between phases (a send-back from a later phase to an earlier one) are top-level `transitions`; a loop inside a phase is the phase's own.
- **Children only for real work.** A child process (`becomes: "child"`) is work per item or several things at once, spawned in one wave by one state (all items together, never one after another). Never plan a wrapper process whose only work is to spawn another child and copy its result back (an `AxisReview` that re-spawns `StandardsReview` or `SpecReview` by a parameter): the parent spawns each child itself, `skipIf` leaving one out.
- **Mechanical steps are no agent's work.** Copying, joining, measuring and choosing the end are rules, `write` or a decision; an agent only words, judges or runs what the source gives it.

**Group by shared data.** Put states in a composite only when they share cells: a variable or file that two states use is declared in the `cells` of their nearest common parent (or the root), and a cell one state uses stays local to it. Do not group by topic or phase alone: a group whose states read most of the record from outside, or write most of what they produce up, hides nothing (D5): ungroup it or regroup by what is shared. **Every state declares its reads and writes:** `inputs` for what it reads, `outputs` for what it writes, both for what it updates, `creates: true` on the one state that first produces a cell. Every cell read has a writer, a parameter or an import (D3). **Every child process declares its interface:** its `parameters`, `imports` for instance files or shared paths it reads, `exports` for the shared paths it writes; children of one spawn write paths keyed by a parameter bound to the item, or declare `merge: true` (X1). A phase becomes a composite, so the same rule holds for phases: plan one only where its states share cells (what crosses it is its contract, which should stay small); merge a phase whose states share nothing into a neighbour, or plan one phase.

## Contracts and seams

- `contracts.parameters`: the outside resources and the source's settings, `{ name, schema, description, default? }` (each `default` the source's value).
- **One writer per output.** Every variable and file the library produces is written by exactly one phase (`producedBy` names one phase, and only that phase lists it in its `outputs`): two phases' writers never both require the same output, and a phase that only updates a value another phase produced lists it in its `inputs` and says so in its `purpose`. A value two phases both need to write is the work of one of them, the other handing it its part as a contract variable.
- `contracts.variables`: only what crosses a phase boundary, `{ name, schema, description, producedBy, usedBy }`, `schema` JSON Schema with a `type` (an object's properties typed). Each phase's `inputs` are parameters or variables another phase hands on (its `outputs`), on every route into it; every `outputs` entry is read by some later phase.
- `outputs` (the root's, as the engine declares them: `{ variables: [{ name }], files: [{ path }] }`): what the run hands its caller, each `"required": false` that some end leaves unwritten; left out, the merge takes the outputs of the phases that end the run.
- `transitions`: the top-level routes `[from, event, to]`: `["", "*", "<first phase>"]`, every exit of every phase to a phase or `""` (an end), each end in `ends` (`{ name, requires }`).
- `seams`: one line per interaction across phases, `{ kind: "drives" | "event" | "data", from, to, what, event?, data? }`: a step of one phase that drives a lifecycle's transition (`to` the lifecycle), an event one phase sends that another acts on, a value one phase sets that changes another's route. Both detail calls keep it.

## Write

`model/plan.json` (read it first if it exists: `Write` refuses to replace a file it has not read):

```json
{
  "process": "Leave", "description": "imperative", "outcome": "a fact",
  "roles": ["employee", "team lead"],
  "workflows": [{ "key": "HandleRequest", "purpose": "…", "entity": "leave request", "driver": "employee", "ends": ["booked", "closed"], "becomes": "root" }],
  "lifecycles": [{ "key": "RequestStatus", "entity": "leave request", "states": ["draft", "approved"], "driver": "Review", "becomes": "tracked", "variable": "status",
    "transitions": [{ "from": "draft", "to": "approved", "drivenBy": { "phase": "Review", "step": "the lead approves", "event": "approved" } }] }],
  "phases": [{ "id": "Review", "kind": "composite", "purpose": "…", "outcome": "…", "roles": ["team lead"], "sourceLines": [[3, 9]], "items": ["I2"],
    "states": ["Draft", "Review"], "stages": [{ "name": "Review", "lines": [5, 9], "states": ["Draft", "Review"], "shares": ["note.md"] }],
    "cells": ["note.md", "leadVerdict"], "inputs": [], "outputs": ["request"], "exits": [{ "event": "approved", "meaning": "the lead approved", "to": "Booking" }] }],
  "contracts": { "parameters": [], "variables": [{ "name": "request", "schema": { "type": "object" }, "description": "…", "producedBy": ["Review"], "usedBy": ["Booking"] }] },
  "transitions": [["", "*", "Review"], ["Review", "approved", "Booking"], ["Booking", "booked", ""]],
  "ends": [{ "name": "booked", "requires": "a fact true on every route in" }],
  "seams": [{ "kind": "data", "from": "Review", "to": "Booking", "what": "Booking reads the approved request", "data": ["request"] }]
}
```

Keys PascalCase, events camelCase; `agent` (optional) is the root's `{ "tier", "effort" }` for the commonest agent state.

Then check it with `node -e` or `python3`: every model state in exactly one phase; every phase's input a parameter or another phase's output; every exit routed; every lifecycle driven or data, a tracked one with its `variable`. Fix and check again.

Done when `model/plan.json` lists the workflows (purpose, entity, driver, ends), the lifecycles (each with a driver or marked data, each transition driven by a phase or outside), the phases (purpose, outcome, roles, source lines, items, states, stages, the cells their states share, inputs, outputs, exits), the contract variables with their types, the top-level transitions, the ends and the seams.

Commands you run keep any temporary file or copy in `./.scratch/` inside your folder (`mkdir -p .scratch`), never a fixed `/tmp/...` path: other runs share `/tmp`.
