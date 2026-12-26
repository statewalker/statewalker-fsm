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

- A stub has no decline rule: a decline is the refined part's business (people.md), and a decline route it needs is a contract change of the outcomes, logged as any other.
- A file output: a `write` (`"write": [{ "path": "blurb.md", "content": "\"stub\"" }]`, tables.md).
- **A stub child process**, for per-item or parallel work: `processes/<Child>/` with `process.json` (its `parameters`, `exports`) and a root holding one stub; the parent's stub is a `spawn` leaf (tables.md, "Fan-out") with its join rules, real from the start: the spawn and join are one act. Its child's root is refined like any part.
- `$K show` marks a stub `[stub]`; `$K diff` lists those left (`STUBS`). Refining a stub removes the `stub` form: the part's real form, agent, decision, write or spawn takes its place, its events and cells kept.
