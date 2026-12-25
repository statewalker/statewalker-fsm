# Chart and manifest format

Shapes: `example/processes/Talk/process.json` (a parameter with its default), `Talk/process.fsm.json` (a composite, forms, an agent), `Programme/process.fsm.json` (`spawns`), `Notes/process.fsm.json` (a child and its failure routes).

- `process.json`: `name` is the folder name; `parameters` (JSON Schema) is the input at start, a parent's or a root's `--params` (outside resources, test knobs such as timer lengths). Each becomes a variable; one not given takes its `default`, the source's value.
- Keys: states PascalCase, events camelCase, never repeated among siblings or at another depth.
- Transitions `[from, event, to]` sit in the parent: `["", "*", "First"]` enters (every composite has one); `[child, event, ""]` leaves the parent, whose parent sees the same event. `"*"` matches any state or event; an unhandled event bubbles up.
- A **composite** has `transitions` and `states`, no `events`: the stages of one goal. Several inner paths to one outcome end in one leaf sending the exit (`Talk/Accepted`). A **leaf** declares `events` (`{ name: "the fact" }`).
- Data: `inputs`/`outputs` `{ files: [{ path, required?, description? }], variables: [{ name, required?, description? }] }`. A leaf with a handler or prompt declares an output (P4). An agent state keeps only its declared outputs. Variables are untyped JSON: the prompt fixes the shape, the reading trigger checks it.
- `spawns: ["Child"]`: running children are cancelled when the state exits; re-entered (after an escalation form), its handler spawns every child again under the same keys and parameters, and only those not done start (other parameters under a key replace the running child).
- `agent: { tools, model, timeout }`: `timeout` in milliseconds, only when slow means failed (a string such as `"10m"` is silently ignored, engine issue #438); else the leaf `timeout`, never both. Tools: the CLI's plus the engine's `ask` (asking a person mid-turn).
- Timers: `after: { "30m": "late" }`, `at: { "order.dueAt": "due" }`; a leaf `timeout: "10m"` sends `timedOut` (unrouted: `failed`): give every agent state one.
- **Engine events** `failed`, `childFailed`, `timedOut`, `cancel` are declared by the build; a trigger returning one declares it too (no clash). Route each in the leaf's own parent, then where the composite's exit goes (`["Length", "failed", ""]` in `Selection`, `["Selection", "failed", ""]` in `Talk`): validate warns otherwise (M1, M6), and a `["*", "failed", ""]` higher up does not count.
- `roles`: a state's participants (the root's: all; not enforced). A form's `addressee.roles` is its initiator. Each event names its sender: a person ("The chair accepted the proposal."), an agent whose output passed its check ("The writer's blurb passed the check."), a check or data decision ("The length read above 30 minutes."), a handler ("The handler wrote programme.md."); `failed`/`timedOut` only that the work failed or ran out of time.

## asks

| kind | answer `value` |
| --- | --- |
| `questions` + `schema` | the object |
| `approval` | `{ decision: "approve" \| "reject", comment? }`; a decline is the form's status, its reason in `answer.reason`; as an acknowledgement, read `reject` as a decline |
| `choice` + `options: [{ value, label }]` | `{ choice: <value> }` |
| `files` | `{ files: [ref…] }` |
| `edit-document` + `document.path` | `{ text }` |

Optional: `default`, `addressee: { kinds: ["person"], roles }`, `deadline` with `onExpiry` (`expire`, `default`).

- A `questions` schema: a flat object of string, number, integer, boolean properties; `enum` (strings only: yes/no is a boolean, a rating a bounded integer), `minLength`, `maxLength`, `minimum`, `maximum`, `default`, `format` (`date`, `date-time`, `email`, `uri`: shown, not checked: parse dates in the trigger). Answers breaking these are refused, so they need no check or path, except text of spaces, which passes `minLength` (`Talk/Propose` trims). No arrays: a list is one string, one item per line (`Programme/Lineup`). A choice with text: a `decision` enum plus optional fields (`Talk/Chair`).

Validator findings needing more than their message: A2 (a trigger assigns its agent state's output: let the agent write it), A3 (no `prompts/<State>.md`: expected until step 4), P2 (an undeclared event returned), P11 (a handler reads an undeclared variable: an input, `"required": false` when only later visits have it).
