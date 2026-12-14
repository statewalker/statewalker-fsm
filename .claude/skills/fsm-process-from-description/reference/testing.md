# Testing every path

One answers file per path, in `<work>/paths/<path>.json`:

```json
{ "process": "Purchase", "expect": "ordered", "params": { "ackWindowMs": 1000 },
  "answers": [
    { "request": "details", "value": { "item": "Laptop", "reason": "Old one broke", "amount": 1400 } },
    { "request": "decide", "value": { "decision": "sendBack", "question": "Which model?" } },
    { "request": "details", "value": { "item": "Laptop X1", "reason": "Old one broke", "amount": 1400 } },
    { "request": "decide", "value": { "decision": "approve" } },
    { "request": "root.2/Cast/ballot", "value": { "choice": "no" } },
    { "request": "ok", "decline": "Not mine" } ] }
```

- `process` is the root, `expect` the event the root ends on, `params` (optional) the start parameters.
- `request` is the ask id for the root instance, or `<instance>/<State>/<ask id>` for a child (children are `root.1`, `root.2`… in spawn order; a child of a child `root.1.1`). Answers are played in order, each to the next open request it names.
- Paths to write: every end and every loop of `MAPPING.md`; a loop repeated with unchanged data (the same question twice, an unchanged resubmission); for parallel work, one child per outcome kind; for waits, a short window through `params`.
- `<skill>/scripts/check.sh <work>` runs them all, one at a time, on fresh homes (`<work>/.home/<path>`), and prints `PASS`, `FAIL (expected X, got Y)` or `NOT ENDED`. Outputs: `<work>/logs/check/<path>.txt`.
- A path that does not pass: `$FSM inspect <run> --home <work>/.home/<path> --history` (the run id is in the output) shows each step, the failed check (`outputs`, `events`, `child`) and its message. A run left waiting has an answer that did not match an open request, or a trigger that never returned.
- `check.sh <work> claude` plays the agent states with the real CLI agent (slower; the agent works in an empty folder, see SKILL.md rule 3).
