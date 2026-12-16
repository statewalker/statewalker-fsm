# Chart and manifest format

## process.json

```json
{ "name": "Delivery", "version": 1, "description": "One sentence.",
  "parameters": { "type": "object", "properties": { "repo": { "type": "string" }, "replyWindowMs": { "type": "integer", "default": 900000 } }, "required": ["repo"] } }
```

`name` is the folder name. `parameters` (a JSON Schema object) is the input at start: for a child, what its parent passes; for a root, what `--params` gives (outside resources, test knobs such as timer lengths). Each parameter given becomes a variable of the instance. A parameter not given takes the schema's `default` (put the source's value there: code.md, `AwaitReply`).

## process.fsm.json

```json
{ "key": "Talk", "description": "Take a talk proposal to a slot in the programme.", "outcome": "The talk is scheduled or declined.",
  "transitions": [["", "*", "Propose"], ["Propose", "submitted", "Selection"], ["Selection", "sendBack", "Propose"],
                  ["Selection", "accepted", "Schedule"], ["Selection", "decline", ""], ["Schedule", "scheduled", ""], …],
  "states": [
    { "key": "Propose", "description": "Describe the talk.", "outcome": "The proposal names a title, an abstract and a length.",
      "events": { "submitted": "The speaker submitted the proposal." },
      "outputs": { "variables": [ { "name": "proposal", "description": "Title, abstract, minutes.", "required": false } ] },
      "asks": { "abstract": { "kind": "questions", "message": "What is your talk about?", "schema": { … } } } },
    { "key": "Selection", "description": "Get every acceptance the length needs.", "outcome": "The proposal is accepted or declined.",
      "transitions": [["", "*", "Chair"], ["Chair", "accept", "Length"], ["Chair", "decline", ""], ["Chair", "sendBack", ""],
                      ["Length", "short", "Accepted"], ["Length", "long", "Committee"], ["Committee", "accept", "Accepted"],
                      ["Committee", "decline", ""], ["Accepted", "accepted", ""]],
      "states": [ { "key": "Chair", … }, { "key": "Length", … }, { "key": "Committee", … }, { "key": "Accepted", … } ] },
    { "key": "Schedule", … } ] }
```

- Keys: states PascalCase, events camelCase; siblings never share a key, and a key never repeats at another depth.
- Transitions `[from, event, to]` sit in the parent: `["", "*", "First"]` enters (every composite needs one), `[child, event, ""]` leaves the parent, and the parent's own parent sees the same event (`Selection` above leaves on `decline` or `accepted`, and `Talk` routes both). The whole example, runnable, is in `example/` (`check.sh example`). `"*"` matches any state or event. An event a state does not handle bubbles to its parent.
- When several inner paths reach one outcome, end them in one small leaf that sends the parent's exit (`Accepted` above), so the parent routes one event per outcome.
- A **composite** is a state with its own `transitions` and `states`: use one to group the stages of one goal (an approval chain, a review round). It has no `events` of its own.
- A **leaf** must declare `events` (`{ name: "the fact" }`), each a value its trigger (or agent) can return, each one fact: a decline folded into an event takes the fact both share (`reject`: "The manager did not approve."). Descriptions are imperatives, a decision's too ("Route by length: the committee above 30 minutes.").
- Data per state: `inputs` and `outputs`, each `{ files: [{ path, required?, description? }], variables: [{ name, required?, description? }] }`. Paths are relative (`draft.md`). A leaf with a handler or a prompt declares at least one output (P4). An agent state keeps only its declared outputs. **Rule 1 of SKILL.md applies to every output**: mark `"required": false` what some exit does not write, and an input that exists only from a later visit on (the previous round's notes).
- Other keys: `asks` (people), `spawns` (`["Child"]`: processes the state may start; its running children are cancelled when the state exits, so a step that leaves it and comes back, an escalation form, spawns again only the children not yet done), `agent` (`{ tools, model, timeout }`, the timeout in milliseconds: a failed agent, `failed`; tools are the CLI's own (`Read`, `Write`, `Bash`) plus the engine's `ask`, which lets the agent ask a person mid-turn: `examples/processes/Triage`), timers `after` (`{ "30m": "late" }`), `at` (`{ "order.dueAt": "due" }`), leaf `timeout` (a duration such as `"10m"`; sends `timedOut`, which unrouted becomes `failed`: the one to give an agent state, so a slow agent has its own route). Output variables carry no type and hold any JSON value (an agent may return an object): a prompt fixes the shape ("a number", "an object with title and minutes"), and the trigger reading it converts or checks it.
- Engine events `failed`, `childFailed`, `timedOut`, `cancel` are declared by the build; route them with a transition (`["Write", "childFailed", ""]`). A trigger that returns one itself (a bounded retry ending in `failed`) declares it in its leaf's `events` too (P2). Route every engine event in the leaf's own parent, then again where the composite's exit goes: `["Length", "failed", ""]` in `Selection`, `["Selection", "failed", ""]` in `Talk`. At run time an unrouted event leaving a composite reaches the grandparent anyway, but `validate` warns (M1, M6) unless the leaf's own parent routes it, and a `["*", "failed", ""]` higher up does not count.

## asks

| kind | answer `value` |
| --- | --- |
| `questions` + `schema` (an object of string, number, integer, boolean properties; `enum` (of strings only: a yes/no is a boolean property, a rating an integer with `minimum` whose top the trigger checks), `minLength`, `minimum`, `default` allowed: the engine refuses an answer that breaks them, so a trigger checks only what a schema cannot say: text of spaces, re-asked as patterns.md says, only in a field one choice needs and the schema cannot require (the question a send-back asks); a field `minLength: 1` requires needs no check, loop or path of its own) | the object |
| `approval` (also an acknowledgement: its `reject` read as a decline) | `{ decision: "approve" \| "reject", comment? }` |
| `choice` + `options: [{ value, label }]` | `{ choice: <value> }` |
| `files` | `{ files: [ref…] }` |
| `edit-document` + `document.path` | `{ text }` |

Optional: `default`, `addressee: { kinds: ["person"], roles: [...] }`, `deadline` with `onExpiry` (`expire` or `default`).

- **A choice with text** (approve, reject, or send back with a question): a `questions` schema with `decision: { type: "string", enum: [...] }` plus the text fields; the trigger maps `decision` to the event. A form is flat: a field only one choice needs is optional in the schema, and the trigger checks it.
- **A list** (up to eight questions, several voters): a string with one item per line (or comma-separated), split in the trigger; arrays are not allowed in a schema.
- **Cancel**: a person cancels by declining the form; the trigger maps `status: "declined"` to an event (`cancelled`).

## Validator findings

`$FSM validate` prints `<severity> <rule> <process> <path>: <message>`. Errors make the library invalid; fix warnings too. The ones met most: S1 (no initial transition), S4 (unreachable state), S6 (an exit event not handled by the parent's parent), S8 (leaf without events), M1/M2 (event handled but not declared, or declared but never handled), P1 (leaf without trigger), A2 (a trigger assigns a variable its agent state declares as output: let the agent write it), P2 (a trigger proposes an undeclared event: every string literal a trigger returns counts, so keep other strings in constants), P4 (working leaf without output), P5 (an absolute path), B1/B2 (spawned child missing, or its parameters do not match its schema).
