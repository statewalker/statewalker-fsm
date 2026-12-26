# Events tables

A leaf lists its events as rules in the chart: the engine fires the first whose `when` (CEL) holds. Every leaf gets a table.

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
      "message": "proposal.md needs a section ## Risks, and amount the cost in whole euros." },
    { "event": "declined", "description": "The request cannot be proposed.", "when": "outputs.event == \"declined\"" }
  ],
  "rounds": { "max": 3, "onExhausted": "checkFailed" }
}
```

- **Rules** `{ event, when, description, message?, reason?, set? }`, in order; a decision's last is `"when": "true"`.
- **Expressions read** `vars`, `params`, `outputs`, `files["<path>"]` (a declared file), `forms.<id>` (`status`: `none`, `open`, `answered`, `declined`, `expired`, `withdrawn`; `value`; `reason`), `children`, `shared["<path>"]`, `state.visit`, `constants`. Functions: `hasHeading`, `containsLoose`, `normalize`, `parse`, `lines`, `trim`, `join`, `slug`, `list.sortBy("<field>")`, CEL's own.
- **Agent states**: the output `event` is the agent's claim; the rule checks the evidence. When none holds, `rounds` sends it back (`revise`) with the rule's `message`; after `max` calls, `onExhausted`. Other outputs get a schema (E1 type-checks rules). Send back only malformed output; a real state of the item is a rule of its own. Check a phrase the agent writes with `containsLoose`, `contains` only for a fixed literal.
- **Forms**: one rule per answer on `forms.<id>.value.<field>`, one for `declined`. A form showing run data writes it with `${<cel>}` in its `message` and fields' `description`s, and `defaults` maps fields to CEL: `"message": "Approve ${vars.item}?"`, `"defaults": { "item": "vars.item" }`. No handler. A form asked again shows the last comment through a variable its send-back rule `set`s.
- **Fan-out**: `"spawn": { "forEach", "key", "process", "parameters", "skipIf"?, "into"? }` (and `spawns`) starts a child per item; the rules join (`children.all(c, c.status == "done")`).
- **Writes**: `"write": [{ "path", "content", "when"?, "shared"? }]` composes a file on entry, before the rules. A child hands its result back with `"shared": true`; the parent reads `shared["sections/" + id + ".md"]` in a `write` or a `spawn`. A rule reads `shared[...]` and `files[...]` only by a literal path: a computed one cannot be watched (validate E1), so compose the parts with a `write` on entry and test the written file, or join on `children`. A file made only of data is always a `write`, never a copy-only agent.
- **Required outputs**: a state's first visit must change each required output; an output another state on some route also writes is `"required": false`, its value checked in the rule.
- **Set only what something later reads** (a rule, a form text, a write, a spawn, an input, an outcome); a counter is `int(vars.n) + 1`; a condition several rules share is `set` once, or kept with lookup tables in the root's `constants`.
- **Keep code** only for: a rule across collections no expression states (`rule`), a structure built step by step (`built`), a stand-in simulating a whole outside world (`standin`), and a computation or outside call no expression gives, a hash or date arithmetic (`code`, with its reason).

Examples: `examples/processes/Proposal/` (agent, form, decision) and `Newsletter/` with `NewsSection/` (forms with `${}`, spawn, writes).

Stand-ins are data: `scripts/standins.ts`, copied to `<Name>/lib/`, plays `<Name>/scripted/standins.json` (its header describes the rows); `scripted/index.ts` exports `export const Draft = play("Draft");` per agent state.
