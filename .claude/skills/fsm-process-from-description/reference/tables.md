# Events tables

A leaf can list its events as rules in the chart instead of exporting a trigger: the engine fires the first rule whose `when` (CEL) holds. Write a table for every agent, form and decision leaf; keep a trigger only where a table cannot reach.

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
- **Expressions read** `vars`, `params`, `outputs` (typed by each output's `schema`), `files["<path>"]` (a declared file), `forms.<id>` (`status`: `none`, `open`, `answered`, `declined`, `expired`, `withdrawn`; `value`; `reason`), `children` (`{ key, status, end }`), `state.visit`, `constants` (the root chart's map). Functions: `hasHeading`, `containsLoose`, `normalize`, `parse`, `lines`, `trim`, CEL's `size`, `all`, `exists`.
- **Agent states**: the output `event` (an enum of the table's events) names the event the agent claims; the rule checks the evidence. When nothing holds, `rounds` sends it back (`revise`, to itself) with the rule's `message`; after `max` calls, `onExhausted`. Every other output gets a schema, so `validate` (E1) type-checks the rules.
- **Malformed, not unwelcome**: send back only malformed output. A real state of the item (an empty pull request, nothing to change) is a rule of its own to the source's event.
- **Forms**: one rule per answer on `forms.<id>.value.<field>`, one for `declined`; `set` copies an answer, `reason` passes a comment on. A table leaf with no handler opens its forms with the chart's static message: a form showing the run's data needs a handler, the table kept.
- **Lookup tables** go in the root's `constants`; a counter is a `set` (`int(vars.n) + 1`).
- **Keep code** for a rule across collections (every item of one file matched in another), a structure built step by step, a spawn or join (a handler), and a stand-in simulating a whole outside world.

Stand-ins can be data: `scripts/standins.ts`, copied to `<Name>/lib/`, plays the rows of `<Name>/scripted/standins.json` (its header describes them); `scripted/index.ts` exports `export const Draft = play("Draft");` per agent state.
