# Chart and manifest

`process.json`: `{ "name": "Delivery", "version": 1, "description": "One sentence.", "parameters": { "type": "object", "properties": { "repo": { "type": "string" }, "replyWindowMs": { "type": "integer", "default": 900000 } }, "required": ["repo"] } }`. `name` is the folder name; `parameters` (JSON Schema) is the input at start (what a parent passes, a root's `--params`); each becomes a variable, its `default` holding the source's value.

`process.fsm.json` (the whole example is in `example/`):

```json
{ "key": "Talk", "roles": ["speaker", "chair", "committee"], "description": "Take a talk proposal to a slot in the programme.",
  "outcome": "The talk is scheduled or declined.",
  "transitions": [["", "*", "Propose"], ["Propose", "submitted", "Selection"], ["Selection", "sendBack", "Propose"],
                  ["Selection", "accepted", "Schedule"], ["Selection", "decline", ""], ["Schedule", "scheduled", ""]],
  "states": [
    { "key": "Propose", "roles": ["speaker"], "description": "Describe the talk.", "outcome": "The proposal names a title, an abstract and a length.",
      "events": { "submitted": "The speaker submitted the proposal." },
      "outputs": { "variables": [ { "name": "proposal", "description": "Title, abstract, minutes.", "required": false } ] },
      "asks": { "abstract": { … } } },
    { "key": "Selection", "description": "Get every acceptance the length needs.", "outcome": "The proposal is accepted, declined or sent back.",
      "transitions": [["", "*", "Chair"], ["Chair", "accept", "Length"], ["Chair", "decline", ""], ["Chair", "sendBack", ""],
                      ["Length", "short", "Accepted"], ["Length", "long", "Committee"], ["Committee", "accept", "Accepted"],
                      ["Committee", "decline", ""], ["Accepted", "accepted", ""]],
      "states": [ … ] },
    { "key": "Schedule", … } ] }
```

- Keys: states PascalCase, events camelCase; no key repeats anywhere in a chart.
- Transitions `[from, event, to]` sit in the parent: `["", "*", "First"]` enters (every composite needs one); `[child, event, ""]` leaves the parent, whose parent then sees the same event. `"*"` matches any state or event; an unhandled event bubbles up.
- A **composite** (`transitions` and `states`, no `events`) groups one goal's stages. Inner paths reaching one outcome end in one pass-through leaf sending the parent's exit (`Accepted`).
- A **leaf** declares `events` (`{ name: "the fact" }`), each a value its trigger or agent can return. Every description is an imperative, a decision's and a pass-through's too ("Route by length: the committee above 30 minutes."), never a statement ("The editor decides.").
- Data: `inputs` and `outputs`, each `{ files: [{ path, required?, description? }], variables: [{ name, required?, description? }] }`. A leaf with a handler or prompt declares an output. Variables are untyped JSON: the producer fixes the shape, the reading trigger checks it.
- `roles`: a state's participants from the `Cast` (the root: every role). Each event description names its sender: a person ("The chair accepted the talk."), an agent whose output passed its check ("The writer's outline passed the check."), a check or decision ("The length read above 30 minutes."), a handler ("The handler posted the comment."). `failed`/`timedOut` say only that the work failed or ran out of time.
- **Engine events** `failed`, `childFailed`, `timedOut`, `cancel` are declared by the build; a trigger returning one declares it in its leaf's `events` too. Route each in the leaf's own parent, then where the composite's exit goes (`["Length", "failed", ""]` in `Selection`, `["Selection", "failed", ""]` in `Talk`): `validate` does not accept a `["*", "failed", ""]` higher up instead.

## Decisions from data

A leaf without handler whose trigger returns one event per branch, exhaustively; its `route` output is `"required": false`. An absent variable is a branch like any other.

## Loops

- **Sent back**: a transition back (`["Review", "reject", "Draft"]`), the rejecting trigger returning `facts: { reason }` (code.md), even across a composite's exit; the reason reaches its sender too, so word it as a fact about the input ("design/nope.md does not exist"). States in the loop keep their outputs required.
- **Bounded when the source says**: "retry up to two times" is three attempts in all (record the reading in `RESULT.md`). Count rounds in a variable the entering trigger sets and the looping one raises, or read `state:visit`, and route `limit`. A form keeps its schema, so past the limit its trigger answers the forbidden choice with an event back to the same form (`facts: { reason: "No rounds left" }`) or routes it to the bounded branch; a path pins that visit. When the source accepts at the bound ("after two rounds it goes out as is"), the bound sends the success event, the remaining notes kept in a variable.
- Only a fact a later step reads, or the source makes binding, may fail a check; a soft rule ("under 400 words") stays in the prompt.

## Validator

`$FSM validate` prints `<severity> <rule> <process> <path>: <message>`; fix warnings too. P1 and A3 are expected until step 4. P11 (a handler reads an undeclared variable): declare it an input, `"required": false` when only a later visit has it.
