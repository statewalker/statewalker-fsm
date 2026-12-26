# Events tables

Every leaf lists its events as rules in the chart; the engine fires the first whose `when` (CEL) holds. Examples: `example/processes/Proposal/` (agent, form, decision) and `packages/fsm.process/examples/processes/Newsletter/` with `NewsSection/` (forms with `${}`, spawn, writes, a child's result handed back). The full language: `packages/fsm.process/docs/authoring.md`, "Events tables".

```json
{
  "key": "Draft",
  "agent": { "tools": ["read_data", "Read", "Write"], "tier": "normal", "effort": "medium" },
  "outputs": {
    "files": [{ "path": "proposal.md" }],
    "variables": [{ "name": "event" }, { "name": "amount", "schema": { "type": "integer", "minimum": 0 } }]
  },
  "events": [
    { "event": "drafted", "description": "The writer's proposal passed the check.",
      "when": "outputs.event == \"drafted\" && hasHeading(files[\"proposal.md\"], \"Risks\") && outputs.amount > 0",
      "message": "proposal.md needs: a section ## Risks; amount the cost in whole euros." }
  ],
  "rounds": { "max": 3, "onExhausted": "checkFailed" }
}
```

- **Rules** `{ event, when, description, message?, reason?, set? }`, in order. `description` is the event's one fact (chart.md); `reason` (CEL string) goes to the next visit's prompt; `set` assigns variables with the step.
- **Expressions read** `vars`, `params`, `outputs` (an agent's), `files["<path>"]` (a declared file), `forms.<id>` (`status`: `none`, `open`, `answered`, `declined`, `expired`, `withdrawn`; `value`; `reason`), `children` (`{ key, status, end, process, parameters }`), `shared["<path>"]` (test `"<path>" in shared` first), `state.visit`, `state.reason`, `constants`. Functions: `hasHeading`, `containsLoose` (an agent's phrase), `normalize`, `parse`, `lines`, `trim`, `join`, `slug`, `list.sortBy("<field>")`, CEL's own (`size`, `has`, `exists`, `all`, `map`, `filter`, `split`, `string`, `int`). JSON Schema `integer` is CEL `int`. Never the clock.

## Per kind of leaf

- **Agent leaf**: the output `event` is the agent's claim (its schema becomes an enum of the table's events), the rule checks the evidence; every other output has a JSON Schema (E1). Each fact the source asks of the outcome is a clause of the success rule. When no rule for the claimed event holds, `rounds` sends it back (`revise`, the transition `[State, "revise", State]`) with that rule's `message`, after `max` calls `onExhausted`. The engine cannot tell which clause failed, so the `message` is a short checklist naming each condition; an independent check with a fix of its own is a rule of its own. A `message` sends back only **malformed** output; a real state of the item (nothing to do, the request cannot be met) is a rule of its own to the source's event. A phrase the agent writes is checked with `containsLoose`, `contains` only for a fixed literal. An output another state on some route in may already have set is `"required": false`, its value checked in the rule. Without `rounds`, a visit where nothing holds fails. An agent leaf's `outputs` are the agent's own (A2): a variable its rule `set`s is not declared there.
- **Form leaf** (`asks`, no agent): one rule per answer, the decline its own (`forms.f.status == "declined"`), no catch-all: an answer the schema accepts that no rule takes makes the engine ask again (`reask`, a self-transition it adds; with `rounds`, `onExhausted` after `max`), so each rule testing a field's value gets a `message` saying what a good answer is. Let the schema refuse what it can (`enum`, `required`, `minLength`): the engine refuses such an answer before any rule runs, so never test `!= ""` on a required enum field (`redundant`). Run data goes in with `${<cel>}` in the `message` and fields' `description`s, and `defaults` pre-fill fields (`"defaults": { "item": "vars.request.item" }`). A form asked again with what the last visit said shows a variable the sending rule `set`s (`${vars.comment}`); `${state.reason}` shows the last reason.
- **Decision**: one rule per branch, exhaustively, the last `"when": "true"`.
- **Fan-out** (children.md): `"spawns": ["Child"]` and `"spawn": { "forEach", "key", "process", "parameters", "skipIf"?, "into"? }`; the rules join (`children.all(c, c.status == "done" && c.end == "published")`, a failed child, once all are done, `children.all(c, c.status == "done") && children.exists(c, c.end == "failed")`).
- **Writes**: `"write": [{ "path", "content", "when"?, "shared"? }]` composes a file on entry (CEL strings), before the spawns and the rules; the file is a declared output. A child hands its result back with `"shared": true`. A file made only of data (joined sections, a list, a copy) is always a `write`, never an agent that only copies. A rule reads `shared[...]` and `files[...]` only by a literal path (E1): compose the parts with a `write` and test that file, or join on `children`.
- **A notice** ("tell them to do X"): text in the `message` of the form the person sees next, or a file a `write` composes for them, never a state of its own.

## Data

- **Required outputs**: a first visit must change each; one another state also writes is `"required": false`, checked in the rule.
- **A list a loop appends to** (filed issues, notes per round) adds only what it lacks: `vars.filed + outputs.new.filter(x, !(x in vars.filed))`.
- **Set only what something later reads** (a rule, a form text or default, a write, a spawn, an input of a later state, an outcome); a counter is `int(vars.n) + 1`; a shared condition is `set` once, or kept in the root's `constants`. Lookup tables are `constants`; a value a caller may change is a parameter.
- **Group by shared data** (chart.md): every state declares its `inputs` and `outputs`; `validate --strict` fails on D and X warnings.
- **Hierarchy**: a composite only for a real phase or region with one purpose, with a `description`, an `outcome` and `outputs` (every file and variable its outcome names, up to the root: A2 s3's root outcome named a comment and labels its `outputs` lacked): what its leaves produce for later states, each written by a leaf inside (O1; `"required": false` for what an exit skips). Data later agent calls need goes in an ancestor's `inputs` or `outputs`: every agent call is shown its ancestors' descriptions, outcomes and inputs with their values.
- **Model and effort**: every agent state has `agent.tier` (`edge`, `small`, `normal`, `big`) and `agent.effort` (`low`, `medium`, `high`), its own or inherited: the commonest pair on the root (or a composite), overrides only where a leaf's work differs; never `agent.model`. `small`, `low`: extraction, classification, copying, checks with clear rules, posting a comment, merging or labelling as told; `normal`, `medium`: writing, judging against rules; `big`, `high`: design, modelling, code across several files, an adversarial or security review. Once the chart is drawn, check each agent state's pair against this list.

## Stand-ins are data

`scripts/standins.ts` is copied verbatim to `<Name>/lib/standins.ts`; `<Name>/scripted/index.ts` exports one line per agent state (`export const Draft = play("Draft");`, `import { play } from "../lib/standins.ts";`); `<Name>/scripted/standins.json` holds the rows, `{ "<State>": [ { "when"?, "attempt"?, "ask"?, "files"?, "outputs", "summary"?, "fail"? } ] }`, the first row that applies played (the header of `standins.ts` gives the matchers and `{{inputs.x}}`, `{{reason}}`, `{{visit}}`). Layer 2 evaluates every row against the table: a row whose outputs no rule takes shows up as `unreached` or `NO CASE`.

## Departures

The library has **no code**. When the source says something no table can say (a rule over data the run does not hold, a computation no CEL expression gives such as a hash (dates are CEL: `timestamp(vars.start) + duration("72h")`, `int(timestamp(...))` for milliseconds), a call to an outside system the engine cannot make), the leaf keeps the closest table the source allows and the gap is a **departure**: a `MAPPING.md` row and a `RESULT.md` entry with what the source says, what the table does instead and why no table can say it. When it changes a route, ask the owner which reading holds (SKILL, "Assumptions and the owner"). A form showing data, a fan-out, a join and a composed file are never departures.
