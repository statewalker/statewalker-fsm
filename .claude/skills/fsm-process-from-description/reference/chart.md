# Chart and manifest format

## process.json

```json
{ "name": "Expense", "version": 1, "description": "One sentence.",
  "parameters": { "type": "object", "properties": { "voter": { "type": "string" } }, "required": ["voter"] } }
```

`name` is the folder name. `parameters` only for a process that takes input at start (every spawned child): each parameter becomes a variable of the child.

## process.fsm.json

```json
{ "key": "Expense", "description": "Collect an expense, then review it.", "outcome": "The expense is approved or rejected.",
  "transitions": [["", "*", "Collect"], ["Collect", "collected", "Review"], ["Review", "approve", ""], ["Review", "reject", ""]],
  "states": [
    { "key": "Collect", "description": "Describe the expense.", "outcome": "The expense has a title and an amount.",
      "events": { "collected": "The employee described the expense." },
      "outputs": { "variables": [ { "name": "expense", "description": "Title and amount." } ] },
      "asks": { "details": { "kind": "questions", "message": "Describe the expense", "schema": { … } } } },
    { "key": "Review", … } ] }
```

- Keys: states PascalCase, events camelCase; siblings never share a key, and a key never repeats at another depth.
- Transitions `[from, event, to]` sit in the parent: `["", "*", "First"]` enters (required in every composite), `[child, event, ""]` leaves the parent, `"*"` matches any state or event. An event a state does not handle bubbles to its parent.
- A leaf must declare `events` (`{ name: "the fact" }`). A composite gets no `events`; its exits are its children's events.
- Data per state: `inputs` and `outputs`, each `{ files: [{ path, required?, description? }], variables: [{ name, required?, description? }] }`. A leaf with a handler or a prompt declares at least one output (P4). An agent state keeps only its declared outputs.
- `asks` (people), `spawns` (`["Child"]`: children the state may start), `agent` (`{ tools, model, timeout }`), timers `after` (`{ "30m": "late" }`), `at` (`{ "order.dueAt": "due" }`), leaf `timeout` (sends `timedOut`).
- Engine events `failed`, `childFailed`, `timedOut`, `cancel` are declared by the build; route them with a transition (`["Write", "childFailed", ""]`) where the source says what happens on failure.

## asks

| kind | answer `value` |
| --- | --- |
| `questions` + `schema` (object of string, number, integer, boolean props) | the object |
| `approval` | `{ decision: "approve" \| "reject", comment? }` |
| `choice` + `options: [{ value, label }]` | `{ choice: <value> }` |
| `files` | `{ files: [ref…] }` |
| `edit-document` + `document.path` | `{ text }` |

Optional: `default`, `addressee: { kinds: ["person"], roles: [...] }`, `deadline` with `onExpiry` (`expire` or `default`).

## Validator findings

`$FSM validate` prints `<severity> <rule> <process> <path>: <message>`. Errors make the library invalid; fix warnings too. The ones met most: S1 (no initial transition), S4 (unreachable state), S6 (an exit event not handled by the parent's parent), S8 (leaf without events), M1/M2 (event handled but not declared, or declared but never handled), P1 (leaf without trigger), P4 (working leaf without output), B1/B2 (spawned child missing, or its parameters do not match its schema).
