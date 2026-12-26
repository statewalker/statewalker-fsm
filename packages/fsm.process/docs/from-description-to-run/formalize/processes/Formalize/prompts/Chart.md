Write the **charts** of the process library from the model, with every leaf's events as a **table** (rules in CEL the engine evaluates), the agent states' **prompts**, and the list of the **residue**: the few leaves a table cannot express, for which a later stage writes code. Then validate them. No triggers, handlers or stand-ins: the paths' stage writes the stand-ins' rows, and the code stage only the residue (none at all when the residue is empty).

Read `model/model.json` (states, ends, loops, Cast, data, outside systems, the owner's answers), `model/events.json` (each state's events, senders and targets, and each event's rule drafted as `when` and `set`) and `source.md`. With `read_data`, read `fsmCli` and `skillDir`. Your models, read with `cat`, and only these: `<skillDir>/reference/tables.md`, and one example: when the model has children (a `perItem` or `parallel` state, work per item), `$(dirname <fsmCli>)/../examples/processes/Newsletter/` and `NewsSection/` (forms with `${}`, a spawn joined in the rules, writes, a child's result handed back); else `$(dirname <fsmCli>)/../examples/processes/Proposal/` (an agent, a form and a decision). Only for a residue leaf, also `<skillDir>/example/processes/` (written with triggers). Read no engine source.

On a later visit, `out/logs/check/summary.txt` and the reason below say which paths failed on the chart: fix those routes, and keep what passed. A reason starting `Check: texts only` (every path passed; the lint named texts) asks for texts alone: reword the events, outcomes and descriptions it names, and change no key, transition, data or parameter.

## Files

`out/processes/<Name>/process.json` and `process.fsm.json`, one folder per process: the root, and one per composite worth its own process (work per item, several things at once, a step several processes reuse). Return the variable `processes`: the names, root first.

- `process.json`: `{ "name", "version": 1, "description", "parameters": <JSON Schema> }`; each parameter's `default` the source's value; outside resources are parameters.
- Keys: states PascalCase, events camelCase; a state key never repeats in a chart.

## The chart

- Transitions `[from, event, to]` sit in the parent, in the source's order: `["", "*", "First"]` enters (every composite needs one); `[child, event, ""]` leaves the parent.
- A **composite** (`transitions`, `states`, no `events`) groups one goal's stages. A **leaf** has its table.
- Every state has an imperative `description` and an `outcome` (a fact a rule can check), its `holds` folded in; a `rest` state is a waiting leaf. Data: `inputs` and `outputs`, `{ "files": [{ "path", "required"? }], "variables": [{ "name", "required"?, "schema"? }] }`, paths never starting with `/`; `"required": false` for what some exit does not write. `roles`: a state's Cast roles; the root lists every role.
- **Texts**: one fact per event (no `or`, no `and` before a second verb); an event sent by a check, decision, handler, join or clock is worded from it ("The check found …"), never as a role's act; a text a parameter decides names the parameter, never its default. The check lints every text.
- **A person's step**: `asks: { "<id>": { "kind": "questions" | "approval" | "choice", "addressee": { "roles": [...] }, "message", "schema": <flat object>, "defaults"? } }`, its outputs optional.
- **An agent's step**: `"agent": { "tools": ["read_data", "Read", "Write", …] }` (`Bash` to run commands), `"timeout": "20m"`, an output `event`, `"rounds": { "max": 3, "onExhausted": "checkFailed" }`, and the transitions `[State, "revise", State]`, `[State, "checkFailed", …]`.
- **Loops**: a transition back; a bounded loop a counter `set` on its rule and a rule before it at the bound; a loop with `bound: null` no counter.
- **Observed events**: a `clock` event is `"after": { "<window>": "<event>" }` (the window a parameter); a `measure` event a rule on the measured variable.
- **Ends**: results the caller acts on differently are distinct ends at the root. `failed`, `childFailed`, `timedOut` go where the composite's exit goes, only where an agent, a child or a timeout exists.
- **Shapes**: modes become a router into one composite per mode; a cancel at any point a small `withdraw<State>` form.

## Tables

Assemble each leaf's `events` from `model/events.json`: one rule per event, `{ "event", "when", "description", "message"?, "reason"?, "set"? }`, `when` and `set` as drafted there (fix any that does not type-check), the description the event's fact; the first rule that holds fires.

- **Agent leaf**: every output but `event` has a JSON Schema; each fact the source asks of the outcome is a clause of the success rule, its `message` what to fix. A phrase the agent writes is checked with `containsLoose` (case, spacing and punctuation free), `contains` only for a fixed literal (a disclaimer, a path). A condition several rules share is written once: `set` it into a variable on an earlier rule, or keep it in `constants`; never restate a decision's rule in a form text, show its result (`vars.unusual`). A `message` sends back only **malformed** output; a real state of the item is a rule of its own to the source's event.
- **Form leaf**: one rule per answer, the decline its own. A form showing the run's data words it with `${<cel>}` in its `message` and fields' `description`s, and pre-fills fields with `defaults` (CEL): `"message": "Approve ${vars.request.item} for ${string(vars.request.amount)} euros?"`, `"defaults": { "item": "vars.request.item" }`. Never a handler for that. A form asked again with what the last visit said (a send-back's comment, the agent's question) shows a variable the rule that sends it back `set`s (`"set": { "comment": "forms.review.value.comment" }`, then `${vars.comment}`): `${}` cannot read the previous visit's reason.
- **Decision**: one rule per branch, the last `"when": "true"`.
- **Fan-out**: `spawns: ["Child"]` and `"spawn": { "forEach", "key", "process", "parameters", "skipIf"?, "into"? }`; the join is in the rules (`children.all(c, c.status == "done" && c.end == "published")`, a failed child `children.exists(...)`). The child is a sibling folder whose `parameters` are the item; it hands its result back with a `write` of `"shared": true`, read by the parent as `shared["<path>"]` (test `"<path>" in shared` first). A child ending on another end (`checkFailed`, `timedOut`) has not published: the join's failure rule catches it. A child with agent states takes a `context` parameter, given in the spawn's `parameters` as a string: the parent's goal, the item's part.
- **Composing a file**: `"write": [{ "path", "content", "when"? }]` on entry (CEL strings; `join`, `slug`, `sortBy`), the file a declared output.
- **Lookup tables** go in the root's `constants`; a value a caller may change is a parameter.
- **Set only what something later reads**: a rule, a form text or default, a write, a spawn, a state's inputs (an agent's prompt input) or an outcome. The check refuses a `set` nobody reads.

## Residue: what a table cannot express

List in `out/logs/residue.json` every leaf that gets code: `{ "states": [{ "process", "state", "kind", "reason" }] }` (`{ "states": [] }` when every leaf has a table, the usual case).

- `rule`: a domain rule across collections no CEL expression can state (every item of one file matched in another, an order or graph check over many records); the reason names the collections. No table.
- `built`: a structure grown step by step over visits. No table.
- `standin`: an agent state whose stand-in must simulate a whole outside world (a repository it changes, a service it calls).
- `code`: only what `${}`, `defaults`, `spawn` and `write` cannot do: a computation no CEL expression gives (a hash, date arithmetic), a call to an outside system. The reason names it and why; the check refuses any entry whose reason is a form showing the run's data, a spawn, a join or a composed file. Its table is kept.

## Prompts

Write `out/processes/<Name>/prompts/<State>.md` for every agent state: what to do, which inputs to read (`read_data` for variables, `Read` for files), which files to write and what each must hold (the success rule's clauses in words), the output variables with `event` among the table's events, and for a send-back (`## How the previous visit ended`) to change only what the reason names. A state using a skill the source names (`Skill` in its tools) says where the skill's file is when the Skill tool does not know it: the agent works in a copy of the run's files, so `.claude/skills/` of a repository is not loaded; "if the Skill tool answers it does not know `<name>`, Read `<repository>/.claude/skills/<name>/SKILL.md` and follow it" (the parameter naming the folder that holds it). End with `Done when …` restating the outcome.

## Validate

Run `node <fsmCli> validate out/processes > out/logs/validate.txt 2>&1` and read it. Do not run the charts (no throwaway stand-ins, no `run`): the paths' stage and Verify run them. Fix every line but a missing trigger (`P1`) of a `rule` or `built` leaf of `out/logs/residue.json`, and validate again. An `E1` line names an expression that does not type-check (`Draft/events[0].when: No such key: amout`): fix the rule or the declaration's schema.

Done when every text passes the lint above, every leaf has a table or a residue entry with its reason, every `set` is read, every agent state has its prompt, `out/logs/validate.txt` holds the validator's output reporting only the residue's `P1` (once code exists: only code errors), and `processes` names every process folder.
