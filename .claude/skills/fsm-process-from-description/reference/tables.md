# Events tables

A leaf lists its events as rules in the chart; the engine fires the first whose `when` (CEL) holds.

```json
{
  "key": "Draft",
  "agent": { "tools": ["read_data", "Read", "Write"] },
  "outputs": {
    "files": [{ "path": "proposal.md" }],
    "variables": [{ "name": "event" }, { "name": "amount", "schema": { "type": "integer", "minimum": 0 } }]
  },
  "events": [
    { "event": "drafted", "description": "The proposal is written, with its cost.",
      "when": "outputs.event == \"drafted\" && hasHeading(files[\"proposal.md\"], \"Risks\") && outputs.amount > 0",
      "message": "proposal.md needs a section ## Risks, and amount the cost in whole euros." }
  ],
  "rounds": { "max": 3, "onExhausted": "checkFailed" }
}
```

- **Rules** `{ event, when, description, message?, reason?, set? }`, in order; a decision's last is `"when": "true"`.
- **Expressions read** `vars`, `params`, `outputs`, `files["<path>"]` (a declared file), `forms.<id>` (`status`: `answered`, `declined`, `expired`…; `value`; `reason`), `children`, `shared["<path>"]`, `state.visit`, `constants`. Functions: `hasHeading`, `containsLoose` (an agent's phrase), `normalize`, `parse`, `lines`, `trim`, `join`, `slug`, `list.sortBy("<field>")`, CEL's own.
- **Agent states**: the output `event` is the agent's claim, the rule checks the evidence; when none holds, `rounds` sends it back (`revise`) with the rule's `message`, after `max` calls `onExhausted`. Other outputs get a schema (E1). Send back only malformed output; a real state of the item is a rule of its own.
- **Forms**: one rule per answer on `forms.<id>.value.<field>`, one for `declined`. Run data goes in with `${<cel>}` in the `message` and fields' `description`s, and `defaults` (`"defaults": { "item": "vars.item" }`); no handler. A form asked again shows the last comment through a variable its send-back rule `set`s. Let the form's schema refuse what it can (`enum`, `required`, `minLength`: the engine refuses such an answer before any rule runs); never test `!= ""` on a required enum field; an answer the schema accepts that no rule takes is asked again (`reask`), so give such a rule a `message`.
- **Fan-out**: `"spawn": { "forEach", "key", "process", "parameters", "skipIf"?, "into"? }` (and `spawns`) starts a child per item, `parameters` the item alone; the rules join (`children.all(c, c.status == "done")`). The child's process description says its part of the parent's outcome; its agents are shown the spawning state.
- **Writes**: `"write": [{ "path", "content", "when"?, "shared"? }]` composes a file on entry. A child hands its result back with `"shared": true`, read by the parent's `write` or `spawn`. A rule reads `shared[...]` and `files[...]` only by a literal path (E1): compose the parts with a `write` and test that file, or join on `children`. A file made only of data is a `write`, never a copy-only agent.
- **Required outputs**: a first visit must change each; one another state also writes is `"required": false`, checked in the rule.
- **Guard optional outputs with `has()`**: an agent may leave out an output with `"required": false`, and reading it bare (`outputs.taken.filter(…)`, `outputs.note != ""`) is an error, not false: no rule holds and the call is sent back or fails. Test it first, `has(outputs.taken) && …` or `!has(outputs.taken) || …`; layer 2 reports an unguarded read (`UNGUARDED`), as stand-ins always supply every output.
- **Set only what something later reads**; a counter is `int(vars.n) + 1`; a shared condition is `set` once, or kept in the root's `constants`.
- **Hierarchy**: a composite only for a real phase or region with one purpose, with a `description`, an `outcome` and `outputs`: what its leaves produce for later states, each written by a leaf inside (O1; `"required": false` for what an exit skips). Data later agent calls need goes in an ancestor's `inputs` or `outputs`: every agent call is shown its ancestors' descriptions, outcomes and inputs.
- **Model and effort**: every agent state has `agent.tier` (`edge`, `small`, `normal`, `big`) and `agent.effort` (`low`, `medium`, `high`), its own or inherited: the commonest pair on the root (or a composite), overrides only where a leaf's work differs; never `agent.model` (a vendor's name). `small`, `low`: extraction, copying, checks with clear rules; `normal`, `medium`: writing, judging against rules; `big`, `high`: design, modelling, code across several files.
- **No code**: every leaf is a table. What a table cannot express (a rule across a whole collection, a structure built step by step, a computation no expression gives) is a **departure**: the table keeps the nearest reading the source allows, and the departure is recorded with its reason and listed in the result; when it changes a route, ask the owner which reading holds.

Examples: `examples/processes/Proposal/` (agent, form, decision) and `Newsletter/` with `NewsSection/` (forms with `${}`, spawn, writes).

Stand-ins are data: `scripts/standins.ts`, copied to `<Name>/lib/`, plays `<Name>/scripted/standins.json` (after `standins.gen.json`, the generated paths' rows); `scripted/index.ts` exports `export const Draft = play("Draft");` per agent state.
