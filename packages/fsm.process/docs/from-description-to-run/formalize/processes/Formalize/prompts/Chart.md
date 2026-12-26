Write the **charts** of the process library from the model, with every leaf's events as a **table** (rules in CEL the engine evaluates), the agent states' **prompts**, and the list of the **residue**: the few leaves a table cannot express, for which a later stage writes code. Then validate them. No triggers, handlers or stand-ins: the paths' stage writes the stand-ins' rows, and the code stage only the residue (none at all when the residue is empty).

Read `model/model.json` (states, ends, loops, Cast, data, outside systems, the owner's answers), `model/events.json` (each state's events, senders and targets) and `source.md`. With `read_data`, read `fsmCli` and `skillDir`. Your models, read with Bash (`cat`, `ls`): `<skillDir>/reference/tables.md` (how to write the tables), `$(dirname <fsmCli>)/../examples/processes/Proposal/` (an agent, a form and a decision as tables, no code), `<skillDir>/example/processes/*/process.fsm.json` and `process.json` (composite, forms, decision, bounded agent check, wait, children per item: written with triggers, which you replace by tables), and `$(dirname <fsmCli>)/../examples/processes/` (`Trip`: two kinds of children). Read no engine source.

On a later visit, `out/logs/check/summary.txt` and the reason below say which paths failed on the chart: fix those routes, and keep what passed. A reason starting `Check: texts only` (every path passed; the lint named texts) asks for texts alone: reword the events, outcomes and descriptions it names, and change no key, transition, data or parameter, since the code and the paths are kept as they are.

## Files

`out/processes/<Name>/process.json` and `process.fsm.json`, one folder per process: the root, and one per composite worth its own process (work per item, several things at once, a step several processes reuse). Return the variable `processes`: the names, root first.

- `process.json`: `{ "name": "<Name>", "version": 1, "description", "parameters": <JSON Schema> }`; each parameter becomes a variable, its `default` the source's value; outside resources are parameters (a repository, a folder).
- Keys: states PascalCase, events camelCase; a state key never repeats in a chart.

## The chart

- Transitions `[from, event, to]` sit in the parent, in the source's order: `["", "*", "First"]` enters (every composite needs one); `[child, event, ""]` leaves the parent, whose parent then sees the same event.
- A **composite** (`transitions`, `states`, no `events`) groups one goal's stages; inner paths reaching one outcome end in one pass-through leaf sending the parent's exit.
- A **leaf** declares its events from `model/events.json` as a table (below), each rule's `description` the fact worded as there.
- **Texts name parameters, not their values**: an event, outcome or description that a parameter decides names the parameter (`"The check found the amount above financeThreshold."`), never its default (`"above 1000 euros"`), which is false once a caller passes another value. The check refuses a text naming a parameter's default without the parameter.
- **One fact per event**: no `or`, no `and` before a second verb; an event sent by a check, decision, handler, join or clock is worded from it (`"The check found …"`), never as a role's act. The check runs the skill's mapping lint over every chart's texts.
- Every state has an imperative `description` and an `outcome` (from the model): a fact a trigger can check in a file or variable.
- Data: `inputs` and `outputs`, each `{ "files": [{ "path", "required"? }], "variables": [{ "name", "required"? }] }`. Paths never start with `/`. A leaf with a handler or prompt declares an output. `"required": false` marks an output some exit does not write (a form's answer, a decision's route) and an input only a later visit has.
- `roles`: a state's Cast roles; the root lists every role.
- **A person's step**: `asks: { "<id>": { "kind": "questions", "addressee": { "roles": [...] }, "message", "schema": <flat object of string, number, integer, boolean, enum of strings> } }`, or `"kind": "approval"`, or `"kind": "choice"`. Its outputs are optional (every form can be declined).
- **An agent's step**: `"agent": { "tools": ["read_data", "Read", "Write", …] }` (`Bash` when it runs commands, `ask` when it asks a person mid-turn), a leaf `"timeout": "20m"`, an output variable `event` (the agent names the event it claims), a table checking the evidence, and `"rounds": { "max": 3, "onExhausted": "checkFailed" }` with the transitions `[State, "revise", State]` and `[State, "checkFailed", …]`.
- **A decision**: a leaf with one rule per branch over variables and parameters, the last `"when": "true"`.
- **States are facts**: each state's `holds` (label and facts) goes into its `outcome` or `description`. A label can be kept as a `status` variable the transition's trigger assigns. A `rest` state becomes a waiting leaf (a form for the role that moves it on, an outside reply, a clock), its `outcome` its `holds`.
- **Observed events** (`model/events.json`'s `observedOn`): a `clock` event becomes a timer or deadline (Waits below; its window a parameter, so a path shortens it); a `measure` event a decision on the measured variable against its threshold.
- **Lifecycles and workflows**: a workflow is a composite of its stages; a lifecycle of an entity a workflow drives becomes the states the workflow's stages leave, named for the entity's facts (`Approved`, not `AfterReview`), or a composite of its own when its states hold work.
- **Loops**: a transition back (`["Review", "sendBack", "Draft"]`); bounded loops end on `checkFailed` (or the source's own event when it accepts at the bound); a loop with `bound: null` (a person leaves it) gets no counter and no guard.

## Tables

A leaf's `events` is an ordered list of rules `{ "event", "when", "description", "message"?, "reason"?, "set"? }`; the first whose `when` holds fires (`<skillDir>/reference/tables.md`). Expressions read `vars`, `params`, `outputs`, `files["<path>"]` (a declared input or output file), `forms.<id>` (`status`, `value`, `reason`), `children`, `state.visit` and `constants`; functions `hasHeading`, `containsLoose`, `normalize`, `parse`, `lines`, `trim` besides CEL's (`size`, `all`, `exists`, `matches`, `contains`).

- **Agent leaf**: every output variable but `event` has a JSON Schema (`"schema": { "type": "integer" }`), so `validate` type-checks the rules; every outcome fact the source asks for is a clause of the success rule's `when` (a heading in a file, a list not empty, a number in range, a value among those the source names), and its `message` tells the agent what to fix. A rule per other claimed event (`outputs.event == "declined"`).
- **Malformed, not unwelcome**: a rule's `message` sends the agent back only for malformed output (a missing heading, a value out of its schema, a list the source says cannot be empty). A real state of the item the agent reports (an empty pull request, nothing to change, no open issue) is a rule of its own to the event the source gives for it, never a send-back and never `checkFailed`.
- **Form leaf** (`asks`): one rule per answer, on `forms.<id>.status` and `forms.<id>.value.<field>`; a declined or expired form its own rule. `set` copies an answer into a variable a later state reads (`"set": { "verdict": "forms.review.value.decision" }`); `reason` passes a comment on (`"reason": "forms.review.value.comment"`).
- **Lookup tables** the source gives (thresholds by kind, people by area) go in the root chart's `constants` (`"constants": { "approvers": { "it": "Lee" } }`), read as `constants.approvers[vars.area]`; a value a caller may change is a parameter instead.
- **A counter or status** a loop needs is a `set` on the rule that loops (`"set": { "sendBacks": "int(vars.sendBacks) + 1" }`, the variable declared with a default), its bound a rule before it (`int(vars.sendBacks) >= params.maxSendBacks`).

## Residue: what a table cannot express

List in `out/logs/residue.json` every leaf that gets no table: `{ "states": [{ "process", "state", "kind", "reason" }] }` (`{ "states": [] }` when every leaf has one). Each `kind`:

- `rule`: a domain rule across collections a table cannot reach (every item of one file matched in another, two lists cross-checked, an order or graph check over many records); the reason names the collections.
- `built`: a structure built step by step (a list grown one item per visit, a merge of several children's results into one file).
- `code`: a leaf whose handler must act: it spawns children (`spawns`), joins them into files, composes a file from others, computes a value no expression gives (a hash, a date's arithmetic, a call to an outside system), or opens a form that shows the run's data (the request a reviewer judges, the draft sent back, the comment to answer): a table leaf opens its forms with the chart's static `message` only, so a form that must show earlier work has a handler (`ctx.form(id, { message, default })`), its table kept.
- `standin`: an agent state whose stand-in must simulate a whole outside world (a repository it changes, a service it calls): rows of outputs cannot.

Write no table for a `rule` or `built` leaf (its trigger is code); a `code` leaf keeps its table when one can read what its handler writes (`children.all(c, c.status == "done")`). Prefer a table: a check of one file's text, an output's value, a form's answer, a count or a comparison is a table, never residue.

## Prompts

Write `out/processes/<Name>/prompts/<State>.md` for every agent state: what to do, which inputs to read (`read_data` for variables, `Read` for files), which files to write and what each must hold (the success rule's clauses in words), the output variables to return with `event` among the table's events, and for a send-back (`## How the previous visit ended`) to change only what the reason names. End with a line `Done when …` restating the outcome.

## Ends

- Results the caller acts on differently are distinct ends, each a `[state, event, ""]` at the root.
- Engine events `failed`, `childFailed`, `timedOut` are failures of the run: route each where the state's composite exit goes (`["Draft", "failed", ""]`), and only where an agent, a child or a timeout exists. A failure in the story is its own event.

## Children, waits, shapes

- **Children**: the parent leaf declares `"spawns": ["Child"]` and routes its join's event and `childFailed`; the child is a sibling folder whose `parameters` are the item; results come back through the shared data, written by the child's last (code) leaf. A child ending on `timedOut` or `checkFailed` has not failed: route it to a leaf returning `failed`. Several kinds at once: one child process per kind. Items one after another: no children, a decision `Pick` over the list and a position. A child also declares a `context` parameter, which the spawning handler fills from the spawning state: what it serves (the parent's goal and the state's description), the parent's inputs it needs (as text), its part, and on a redo the reason and its previous result; each of its agent states takes `context` as an input.
- **Waits**: `"after": { "15m": "expired" }`, or a parameter for the window (`replyWindowMs`, the source's value as default) read by a clock trigger; a deadline as a date: a start parameter in epoch ms.
- **Shapes**: modes become a router (a `mode` parameter or a classifying decision) into one composite per mode, a request matching none to its own end; a step two branches share is one state both enter; a cancel at any point is a small `withdraw<State>` form on each long-lived leaf.

## Validate

Run `node <fsmCli> validate out/processes > out/logs/validate.txt 2>&1` and read it. Fix every line but a missing trigger (`P1`) of a leaf `out/logs/residue.json` lists, and validate again. An `E1` line names an expression that does not type-check against the declarations (`Draft/events[0].when: No such key: amout`): fix the rule or the output's schema.

Done when every event and outcome text passes the lint above, every leaf has a table or a residue entry with its reason, every agent state has its prompt, `out/logs/validate.txt` holds the validator's output reporting only the residue's `P1` (once code exists: only code errors), and `processes` names every process folder.
