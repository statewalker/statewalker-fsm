Write the **charts** of the process library from the model, then validate them. No triggers, handlers, prompts or stand-ins yet: a later stage writes those.

Read `model/model.json` (states, ends, loops, Cast, data, outside systems, the owner's answers), `model/events.json` (each state's events, senders and targets) and `source.md`. With `read_data`, read `fsmCli` and `skillDir`. Your models, read with Bash (`cat`, `ls`): `<skillDir>/example/processes/*/process.fsm.json` and `process.json` (composite, forms, decision, bounded agent check, wait, children per item), and `$(dirname <fsmCli>)/../examples/processes/` (`Trip`: two kinds of children).

On a later visit, `out/logs/check/summary.txt` and the reason below say which paths failed on the chart: fix those routes, and keep what passed. A reason starting `Check: texts only` (every path passed; the lint named texts) asks for texts alone: reword the events, outcomes and descriptions it names, and change no key, transition, data or parameter, since the code and the paths are kept as they are.

## Files

`out/processes/<Name>/process.json` and `process.fsm.json`, one folder per process: the root, and one per composite worth its own process (work per item, several things at once, a step several processes reuse). Return the variable `processes`: the names, root first.

- `process.json`: `{ "name": "<Name>", "version": 1, "description", "parameters": <JSON Schema> }`; each parameter becomes a variable, its `default` the source's value; outside resources are parameters (a repository, a folder).
- Keys: states PascalCase, events camelCase; a state key never repeats in a chart.

## The chart

- Transitions `[from, event, to]` sit in the parent, in the source's order: `["", "*", "First"]` enters (every composite needs one); `[child, event, ""]` leaves the parent, whose parent then sees the same event.
- A **composite** (`transitions`, `states`, no `events`) groups one goal's stages; inner paths reaching one outcome end in one pass-through leaf sending the parent's exit.
- A **leaf** declares `events` (`{ "name": "the fact" }`) from `model/events.json`, worded as there.
- **Texts name parameters, not their values**: an event, outcome or description that a parameter decides names the parameter (`"The check found the amount above financeThreshold."`), never its default (`"above 1000 euros"`), which is false once a caller passes another value. The check refuses a text naming a parameter's default without the parameter.
- **One fact per event**: no `or`, no `and` before a second verb; an event sent by a check, decision, handler, join or clock is worded from it (`"The check found …"`), never as a role's act. The check runs the skill's mapping lint over every chart's texts.
- Every state has an imperative `description` and an `outcome` (from the model): a fact a trigger can check in a file or variable.
- Data: `inputs` and `outputs`, each `{ "files": [{ "path", "required"? }], "variables": [{ "name", "required"? }] }`. Paths never start with `/`. A leaf with a handler or prompt declares an output. `"required": false` marks an output some exit does not write (a form's answer, a decision's route) and an input only a later visit has.
- `roles`: a state's Cast roles; the root lists every role.
- **A person's step**: `asks: { "<id>": { "kind": "questions", "addressee": { "roles": [...] }, "message", "schema": <flat object of string, number, integer, boolean, enum of strings> } }`, or `"kind": "approval"`, or `"kind": "choice"`. Its outputs are optional (every form can be declined).
- **An agent's step**: `"agent": { "tools": ["read_data", "Read", "Write", …] }` (`Bash` when it runs commands, `ask` when it asks a person mid-turn), a leaf `"timeout": "20m"`, events for its success, `revise` (back to itself) and `checkFailed` on the third failed check.
- **A decision**: a leaf with one event per branch and no handler.
- **States are facts**: each state's `holds` (label and facts) goes into its `outcome` or `description`. A label can be kept as a `status` variable the transition's trigger assigns. A `rest` state becomes a waiting leaf (a form for the role that moves it on, an outside reply, a clock), its `outcome` its `holds`.
- **Observed events** (`model/events.json`'s `observedOn`): a `clock` event becomes a timer or deadline (Waits below; its window a parameter, so a path shortens it); a `measure` event a decision on the measured variable against its threshold.
- **Lifecycles and workflows**: a workflow is a composite of its stages; a lifecycle of an entity a workflow drives becomes the states the workflow's stages leave, named for the entity's facts (`Approved`, not `AfterReview`), or a composite of its own when its states hold work.
- **Loops**: a transition back (`["Review", "sendBack", "Draft"]`); bounded loops end on `checkFailed` (or the source's own event when it accepts at the bound); a loop with `bound: null` (a person leaves it) gets no counter and no guard.

## Ends

- Results the caller acts on differently are distinct ends, each a `[state, event, ""]` at the root.
- Engine events `failed`, `childFailed`, `timedOut` are failures of the run: route each where the state's composite exit goes (`["Draft", "failed", ""]`), and only where an agent, a child or a timeout exists. A failure in the story is its own event.

## Children, waits, shapes

- **Children**: the parent leaf declares `"spawns": ["Child"]` and routes its join's event and `childFailed`; the child is a sibling folder whose `parameters` are the item; results come back through the shared data, written by the child's last (code) leaf. A child ending on `timedOut` or `checkFailed` has not failed: route it to a leaf returning `failed`. Several kinds at once: one child process per kind. Items one after another: no children, a decision `Pick` over the list and a position. A child also declares a `context` parameter, which the spawning handler fills from the spawning state: what it serves (the parent's goal and the state's description), the parent's inputs it needs (as text), its part, and on a redo the reason and its previous result; each of its agent states takes `context` as an input.
- **Waits**: `"after": { "15m": "expired" }`, or a parameter for the window (`replyWindowMs`, the source's value as default) read by a clock trigger; a deadline as a date: a start parameter in epoch ms.
- **Shapes**: modes become a router (a `mode` parameter or a classifying decision) into one composite per mode, a request matching none to its own end; a step two branches share is one state both enter; a cancel at any point is a small `withdraw<State>` form on each long-lived leaf.

## Validate

Run `node <fsmCli> validate out/processes > out/logs/validate.txt 2>&1` and read it. Fix every line but the missing triggers (`P1`) and prompts (`A3`), which the next stage writes, and validate again.

Done when every event and outcome text passes the lint above, `out/logs/validate.txt` holds the validator's output reporting only `P1` and `A3` (once code exists: only code errors), and `processes` names every process folder.
