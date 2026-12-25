# Chart and manifest format

## process.json

```json
{ "name": "Delivery", "version": 1, "description": "One sentence.",
  "parameters": { "type": "object", "properties": { "repo": { "type": "string" }, "replyWindowMs": { "type": "integer", "default": 900000 } }, "required": ["repo"] } }
```

`name` is the folder name. `parameters` (JSON Schema): the start input (a parent's spawn parameters, a root's `--params`: outside resources, test knobs), each an instance variable, its `default` the source's value.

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

- Keys: states PascalCase, events camelCase; unique across the whole chart.
- Transitions `[from, event, to]` sit in the parent: `["", "*", "First"]` enters (every composite needs one); `[child, event, ""]` leaves the parent, whose parent sees the same event. `"*"` matches any state or event; an unhandled event bubbles up.
- A **composite** has `transitions` and `states`, no `events`: one goal's stages. Inner paths reaching one outcome end in one small leaf sending the exit (`Accepted`): one event per outcome.
- A **leaf** declares `events` (`{ name: "the fact" }`), each a value its trigger can return. Descriptions are imperatives for decisions ("Route by length: the committee above 30 minutes."), people's steps ("Ask the editor to choose publish, hold or rewrite.") and pass-throughs ("Record the chosen option and go on to sign-off.") too.
- `inputs`/`outputs`: `{ files: [{ path, required?, description? }], variables: [{ name, required?, description? }] }`, paths relative; `required`: rule 1. An agent state keeps only its declared outputs. Output variables are untyped JSON: the prompt fixes the shape, the reading trigger checks it.
- `spawns` (`["Child"]`): processes it may start, cancelled when it exits. Re-entered (after an escalation form), its handler spawns every child again under the same keys and parameters; only those not done start (other parameters under a key replace the running child).
- `agent`: `{ tools, model, timeout }`, the timeout a duration or milliseconds, past which the agent `failed`: only when slow means failed; else the leaf `timeout`, never both. Tools: the CLI's (`Read`, `Write`, `Bash`) plus the engine's `ask` (the agent asks a person mid-turn: `examples/processes/Triage`).
- Timers: `after` (`{ "30m": "late" }`), `at` (`{ "order.dueAt": "due" }`). A leaf `timeout` (`"10m"`) sends `timedOut` (unrouted: `failed`): give agent states one, so a slow agent has its own route.
- **Engine events** `failed`, `childFailed`, `timedOut`, `cancel` are declared by the build; a trigger returning one itself also declares it (P2; no clash). Route each in the leaf's own parent, then where the composite's exit goes (`["Length", "failed", ""]` in `Selection`, `["Selection", "failed", ""]` in `Talk`): unrouted ones still reach the grandparent, but validate warns (M1, M6), and a higher `["*", "failed", ""]` does not count.

**Roles.** A state's `roles` lists its participants (the root: every role; not enforced). A form's `addressee.roles` names its initiator, whose answer ends the state (checked by the host). Each event description names its sender: a person ("The chair accepted the talk."), an agent whose output passed its check ("The writer's outline passed the check."), a check or data decision ("The check found the diff empty.", "The length read above 30 minutes."), a handler ("The handler posted the comment."). `failed`/`timedOut` say only that the work failed or ran out of time.

## asks

| kind | answer `value` |
| --- | --- |
| `questions` + `schema` | the object |
| `approval` | `{ decision: "approve" \| "reject", comment? }` (a reject's reason in `comment`; a decline is the form's status, reason in `answer.reason`; as an acknowledgement read `reject` like a decline) |
| `choice` + `options: [{ value, label }]` | `{ choice: <value> }` |
| `files` | `{ files: [ref…] }` |
| `edit-document` + `document.path` | `{ text }` |

Optional: `default`, `addressee: { kinds: ["person"], roles: [...] }`, `deadline` with `onExpiry` (`expire` or `default`).

- A **schema** is a flat object of string, number, integer, boolean properties with `enum` (strings only: yes/no is a boolean, a rating a bounded integer), `minLength`, `maxLength`, `minimum`, `maximum`, `default`, `format` (`date`, `date-time`, `email`, `uri`: shown, not checked). The engine refuses answers breaking these (no check or path needed), but text of spaces passes `minLength`: the trigger trims it. A field only one choice needs is optional, checked by its trigger.
- **A choice with text** (approve, reject, send back with a question): `decision: { type: "string", enum: [...] }` plus text fields; the trigger maps `decision` to the event.
- **A list**: one string, one item per line or comma-separated, split by the trigger (no arrays).
- **Cancel** is declining the form (patterns.md, "Declines").

## Validator findings

`<severity> <rule> <process> <path>: <message>`; fix warnings too. A3 (no `prompts/<State>.md`) is expected until step 4. P2: code.md, triggers. P11 (a handler reads an undeclared variable): declare it as an input, `"required": false` when only later visits have it.
