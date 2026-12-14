# Chart and manifest format

## process.json

```json
{ "name": "Incident", "version": 1, "description": "One sentence.",
  "parameters": { "type": "object", "properties": { "repo": { "type": "string" }, "ackWindowMs": { "type": "integer", "default": 900000 } }, "required": ["repo"] } }
```

`name` is the folder name. `parameters` (a JSON Schema object) is the input at start: for a child, what its parent passes; for a root, what `--params` gives (outside resources, test knobs such as timer lengths). Each parameter given becomes a variable of the instance. A `default` in the schema is documentation only: a parameter not given is `undefined`, so code that reads it falls back to the source's value itself (code.md, `Page`).

## process.fsm.json

```json
{ "key": "Purchase", "description": "Take a purchase request to an order.", "outcome": "The request is ordered or rejected.",
  "transitions": [["", "*", "Request"], ["Request", "submitted", "Approval"], ["Approval", "approved", "Order"],
                  ["Approval", "reject", ""], ["Order", "ordered", ""]],
  "states": [
    { "key": "Request", "description": "Describe the purchase.", "outcome": "The request names an item, a reason and an amount.",
      "events": { "submitted": "The requester submitted the request." },
      "outputs": { "variables": [ { "name": "request", "description": "Item, reason, amount.", "required": false } ] },
      "asks": { "details": { "kind": "questions", "message": "What do you want to buy?", "schema": { … } } } },
    { "key": "Approval", "description": "Get every approval the amount needs.", "outcome": "The request is approved or rejected.",
      "transitions": [["", "*", "Manager"], ["Manager", "approve", "Route"], ["Manager", "reject", ""],
                      ["Route", "small", "Approved"], ["Route", "large", "Finance"], ["Finance", "approve", "Approved"],
                      ["Finance", "reject", ""], ["Approved", "approved", ""]],
      "states": [ { "key": "Manager", … }, { "key": "Route", … }, { "key": "Finance", … }, { "key": "Approved", … } ] },
    { "key": "Order", … } ] }
```

- Keys: states PascalCase, events camelCase; siblings never share a key, and a key never repeats at another depth.
- Transitions `[from, event, to]` sit in the parent: `["", "*", "First"]` enters (every composite needs one), `[child, event, ""]` leaves the parent, and the parent's own parent sees the same event (`Approval` above leaves on `reject` or `approved`, and `Purchase` routes both). `"*"` matches any state or event. An event a state does not handle bubbles to its parent.
- When several inner paths reach one outcome, end them in one small leaf that sends the parent's exit (`Approved` above), so the parent routes one event per outcome.
- A **composite** is a state with its own `transitions` and `states`: use one to group the stages of one goal (an approval chain, a review round). It has no `events` of its own.
- A **leaf** must declare `events` (`{ name: "the fact" }`), each one fact.
- Data per state: `inputs` and `outputs`, each `{ files: [{ path, required?, description? }], variables: [{ name, required?, description? }] }`. Paths are relative (`draft.md`). A leaf with a handler or a prompt declares at least one output (P4). An agent state keeps only its declared outputs. **Rule 1 of SKILL.md applies to every output**: mark `"required": false` what some exit or a later visit does not change.
- Other keys: `asks` (people), `spawns` (`["Child"]`: processes the state may start), `agent` (`{ tools, model, timeout }`), timers `after` (`{ "30m": "late" }`), `at` (`{ "order.dueAt": "due" }`), leaf `timeout` (sends `timedOut`).
- Engine events `failed`, `childFailed`, `timedOut`, `cancel` are declared by the build; route them with a transition (`["Write", "childFailed", ""]`). A trigger that returns one itself (a bounded retry ending in `failed`) declares it in its leaf's `events` too (P2).

## asks

| kind | answer `value` |
| --- | --- |
| `questions` + `schema` (an object of string, number, integer, boolean properties; `enum`, `minLength`, `minimum`, `default` allowed) | the object |
| `approval` | `{ decision: "approve" \| "reject", comment? }` |
| `choice` + `options: [{ value, label }]` | `{ choice: <value> }` |
| `files` | `{ files: [ref…] }` |
| `edit-document` + `document.path` | `{ text }` |

Optional: `default`, `addressee: { kinds: ["person"], roles: [...] }`, `deadline` with `onExpiry` (`expire` or `default`).

- **A choice with text** (approve, reject, or send back with a question): a `questions` schema with `decision: { type: "string", enum: [...] }` plus the text fields; the trigger maps `decision` to the event.
- **A list** (up to eight questions, several voters): a string with one item per line (or comma-separated), split in the trigger; arrays are not allowed in a schema.
- **Cancel**: a person cancels by declining the form; the trigger maps `status: "declined"` to an event (`cancelled`).

## Validator findings

`$FSM validate` prints `<severity> <rule> <process> <path>: <message>`. Errors make the library invalid; fix warnings too. The ones met most: S1 (no initial transition), S4 (unreachable state), S6 (an exit event not handled by the parent's parent), S8 (leaf without events), M1/M2 (event handled but not declared, or declared but never handled), P1 (leaf without trigger), P2 (a trigger proposes an undeclared event: every string literal a trigger returns counts, so keep other strings in constants), P4 (working leaf without output), P5 (an absolute path), B1/B2 (spawned child missing, or its parameters do not match its schema).
