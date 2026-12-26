The maintainer ordered a state for the item. Trust the order: do not evaluate the item, look at the code or argue. Only work out what must be asked before it is applied.

Read `item.json` and the variables with `read_data`. Write `override.json`:

```
{
  "state": "<triageRequest.state>",
  "category": "bug",
  "reason": null,
  "unusual": false,
  "why": null,
  "questions": [ { "about": "brief", "question": "…" } ]
}
```

- `category`: the item's own from `categoryRoles`; when it carries none, or both, the one you propose from its text.
- `reason`: `triageRequest.reason`, or null when it has none. Do not infer one.
- `unusual`: the normal moves are `unlabeled` to `needs-triage`; `needs-triage` to `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`; `needs-info` to `needs-triage` once the reporter has replied. Any other move from `currentState` is unusual, and so is a normal one that something on the item speaks against (it is closed; the reporter has not replied). `why` says it in one sentence.
- `questions`: one for each case that applies, and no other:
  - `transition`: the move is unusual. Ask whether to go ahead, saying why it looks unusual.
  - `reason`: the state is `wontfix` and `reason` is null. Ask which of the three reasons applies.
  - `category`: the item does not carry exactly one category role. Ask whether your proposed one is right, or none.
  - `brief`: the state is `ready-for-agent`. Ask whether to write an agent brief.
