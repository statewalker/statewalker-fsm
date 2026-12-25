# Chart and manifest format

## process.json

```json
{ "name": "Delivery", "version": 1, "description": "One sentence.",
  "parameters": { "type": "object", "properties": { "repo": { "type": "string" }, "replyWindowMs": { "type": "integer", "default": 900000 } }, "required": ["repo"] } }
```

`name` is the folder name. `parameters` (a JSON Schema object) is the input at start: what a child's parent passes, or a root's `--params` (outside resources, test knobs such as timer lengths). Each becomes a variable of the instance; one not given takes the schema's `default`, which holds the source's value (code.md, `AwaitReply`).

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
- Transitions `[from, event, to]` sit in the parent: `["", "*", "First"]` enters (every composite needs one), `[child, event, ""]` leaves the parent, whose own parent sees the same event (`Selection` leaves on `decline` or `accepted`; `Talk` routes both). `"*"` matches any state or event; an event a state does not handle bubbles to its parent. The whole example runs in `example/` (`check.sh example`).
- A **composite** is a state with its own `transitions` and `states` and no `events`: use one to group the stages of one goal (an approval chain, a review round). When several inner paths reach one outcome, end them in one small leaf that sends the parent's exit (`Accepted`), so the parent routes one event per outcome.
- A **leaf** declares `events` (`{ name: "the fact" }`), each a value its trigger (or agent) can return; a decline folded into an event takes the fact both share (`reject`: "The manager did not approve."). A decision's description is an imperative too ("Route by length: the committee above 30 minutes."), and so is a person's step ("Ask the editor to choose publish, hold or rewrite.") and a pass-through ("Record the chosen option and go on to sign-off."): never a statement ("The editor decides.").
- Data per state: `inputs` and `outputs`, each `{ files: [{ path, required?, description? }], variables: [{ name, required?, description? }] }`, paths relative (`draft.md`). A leaf with a handler or a prompt declares at least one output (P4). An agent state keeps only its declared outputs. `required` follows rule 1 of SKILL.md. Output variables are untyped JSON (an agent may return an object): the prompt fixes the shape ("an object with title and minutes"), the trigger reading it converts or checks it.
- `spawns` (`["Child"]`): processes the state may start. Its running children are cancelled when the state exits, so a step that leaves it and comes back (an escalation form) spawns again only the children not yet done: its handler spawns every child again under the same keys and parameters, and the engine starts only those not done (a child started again with other parameters under the same key replaces the running one).
- `agent`: `{ tools, model, timeout }`, the timeout a number of milliseconds (past it: `failed`; a string such as `"10m"` is silently ignored, engine issue #438); use it only when a slow agent should count as failed, else the leaf `timeout` below, never both. Tools are the CLI's own (`Read`, `Write`, `Bash`) plus the engine's `ask`, which lets the agent ask a person mid-turn (`examples/processes/Triage`).
- Timers: `after` (`{ "30m": "late" }`), `at` (`{ "order.dueAt": "due" }`). A leaf `timeout` (a duration such as `"10m"`) sends `timedOut`, which unrouted becomes `failed`: give one to an agent state, so a slow agent has its own route.
- **Engine events** `failed`, `childFailed`, `timedOut`, `cancel` are declared by the build; a trigger that returns one itself (a bounded retry ending in `failed`) declares it in its leaf's `events` too (P2; the two declarations do not clash). Route each in the leaf's own parent, then again where the composite's exit goes: `["Length", "failed", ""]` in `Selection`, `["Selection", "failed", ""]` in `Talk`. At run time an unrouted event leaving a composite reaches the grandparent anyway, but `validate` warns (M1, M6) unless the leaf's own parent routes it; a `["*", "failed", ""]` higher up does not count.

A state's `roles` lists its participants (`Cast` in `MAPPING.md`; the root's, every role; a record the engine does not enforce); a form's `addressee.roles` names its initiator (the host checks it when someone answers), the role whose answer ends the state, and each event's description names its sender: a person ("The chair accepted the talk."), an agent whose output passed its check ("The writer's outline passed the check."), a check or a data decision ("The check found the diff empty.", "The length read above 30 minutes."), a handler ("The handler posted the comment."). The engine's own `failed` and `timedOut` say only that the work failed or ran out of time.

## asks

| kind | answer `value` |
| --- | --- |
| `questions` + `schema` | the object |
| `approval` (`reject` is an answer, `decision: "reject"`, its reason in `comment`; a decline is the form's own status, its reason in `answer.reason`; as an acknowledgement, read `reject` like a decline) | `{ decision: "approve" \| "reject", comment? }` |
| `choice` + `options: [{ value, label }]` | `{ choice: <value> }` |
| `files` | `{ files: [ref…] }` |
| `edit-document` + `document.path` | `{ text }` |

Optional: `default`, `addressee: { kinds: ["person"], roles: [...] }`, `deadline` with `onExpiry` (`expire` or `default`).

- A `questions` **schema** is a flat object of string, number, integer and boolean properties, with `enum` (strings only: a yes/no is a boolean, a rating an integer with `minimum` and `maximum`), `minLength`, `maxLength`, `minimum`, `maximum`, `default`, and `format` (`date`, `date-time`, `email`, `uri`: shown to the person, not checked, so the trigger parses a date). The engine refuses an answer that breaks the others, so a field `minLength: 1` requires needs no check, loop or path, unless text of spaces matters (it passes `minLength`): then the trigger trims it. A field only one choice needs (the question a send-back asks) is optional in the schema; its trigger checks it, text of spaces re-asked (patterns.md, "Asked until given").
- **A choice with text** (approve, reject, or send back with a question): `decision: { type: "string", enum: [...] }` plus the text fields; the trigger maps `decision` to the event.
- **A list** (up to eight questions, several voters): a string with one item per line (or comma-separated), split in the trigger; a schema takes no arrays.
- **Cancel** is declining the form (patterns.md, "Declines").

## Validator findings

`$FSM validate` prints `<severity> <rule> <process> <path>: <message>`. Errors make the library invalid; fix warnings too. The ones met most: S1 (no initial transition), S4 (unreachable state), S6 (an exit event not handled by the parent's parent), S8 (leaf without events), M1/M2 (event handled but not declared, or declared but never handled), P1 (leaf without trigger), A2 (a trigger assigns a variable its agent state declares as output: let the agent write it), P2 (a trigger proposes an undeclared event: code.md, triggers), P4 (working leaf without output), P5 (an absolute path), B1/B2 (spawned child missing, or its parameters do not match its schema), A3 (an agent state without `prompts/<State>.md`: expected until step 4), P11 (a handler reads a variable its state does not declare: declare it as an input, `"required": false` when only a later visit has it).
