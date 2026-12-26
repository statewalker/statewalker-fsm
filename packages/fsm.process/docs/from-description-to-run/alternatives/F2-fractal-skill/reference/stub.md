# Stubs

A stub is a rough part: a leaf whose only form is `stub`, an enum of its outcomes. It makes the rough chart valid, reachable on every outcome and checkable by `check.sh --static` before any part is real. Each rule `set`s the stub's outputs with a placeholder of the right shape, so the data flow is checked too.

```json
{
  "key": "Accept",
  "description": "Have the talk accepted by whoever must accept it.",
  "outcome": "decision is accepted or declined.",
  "inputs": { "variables": [{ "name": "proposal", "description": "Title, abstract, length in minutes." }] },
  "outputs": { "variables": [{ "name": "decision", "description": "accepted or declined." }] },
  "asks": { "stub": { "kind": "questions", "message": "Stub Accept: pick its outcome.",
    "schema": { "type": "object", "required": ["outcome"],
      "properties": { "outcome": { "type": "string", "enum": ["accepted", "declined"] } } } } },
  "events": [
    { "event": "accepted", "description": "The chair and committee accepted the talk.",
      "when": "forms.stub.status == \"answered\" && forms.stub.value.outcome == \"accepted\"", "set": { "decision": "\"accepted\"" } },
    { "event": "declined", "description": "The chair or committee declined the talk.",
      "when": "forms.stub.status == \"answered\" && forms.stub.value.outcome == \"declined\"", "set": { "decision": "\"declined\"" } }
  ]
}
```

- A stub has no decline rule (the static check warns `DECLINE` for it), but its enum and events hold the outcomes its kind always has (SKILL step 1): a person's decline outcome, an agent's `failed`/`checkFailed` (plain rules on the stub form, so the routes exist before the agent does), a spawn's `childFailed`.
- Declare as `inputs` only what crosses into the stub from earlier states (a parameter read through `params.*` needs no declaration; `$K` lists it as `param:x`), and as `outputs` every variable or file a later rule tests.
- A file output: a `write` (`"write": [{ "path": "blurb.md", "content": "\"stub\"" }]`, tables.md).
- **A stub child process**, for per-item or parallel work: `processes/<Child>/` with `process.json` (its `parameters`, `exports`) and a root holding one stub; the parent's stub is a `spawn` leaf (tables.md, "Fan-out") with its join rules, real from the start: the spawn and join are one act. Its child's root is refined like any part.
- `$K show` marks a stub `[stub]`; `$K diff` lists those left (`STUBS`). Refining a stub removes the `stub` form: the part's real form, agent, decision, write or spawn takes its place, its events and cells kept.
