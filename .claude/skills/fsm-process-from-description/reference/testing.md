# Testing every path

One answers file per path, in `<work>/paths/<path>.json`:

```json
{ "process": "Purchase", "expect": "ordered", "route": ["Manager", "Request", "Manager", "Order"],
  "params": { "ackWindowMs": 1000 },
  "answers": [
    { "request": "details", "value": { "item": "Laptop", "reason": "Old one broke", "amount": 1400 } },
    { "request": "decide", "value": { "decision": "sendBack", "question": "Which model?" } },
    { "request": "details", "value": { "item": "Laptop X1", "reason": "Old one broke", "amount": 1400 } },
    { "request": "decide", "value": { "decision": "approve" } },
    { "request": "root.2/Cast/ballot", "value": { "choice": "no" } },
    { "request": "ok", "decline": "Not mine" } ] }
```

- `process` is the root, `expect` the event the root ends on (engine events count: `failed`, `childFailed`), `params` (optional) the start parameters.
- `route` (optional) lists states the root must enter, in this order (others may come between). Give one whenever two paths end on the same event: the end alone does not show which way the run went. The route taken is printed at the end of `logs/check/<path>.txt`.
- `request` is the ask id for the root instance, or `<instance>/<State>/<ask id>` for a child (children are `root.1`, `root.2`… in spawn order; a child of a child `root.1.1`). Answers are played in order, each to the next open request it names.
- Paths to write: every end and every loop of `MAPPING.md`; a loop repeated with unchanged data (the same question twice, an unchanged resubmission); for parallel work, one child per outcome kind; for waits, a short window through `params`; for `failed` and `childFailed`, one path per place they lead to (not per state that can fail).
- A failure path makes a stand-in throw (code.md, Agent states).
- `<skill>/scripts/check.sh <work>` runs them all, one at a time, on fresh homes (`<work>/.home/<path>`), and prints `PASS`, `FAIL (expected X, got Y)` or `NOT ENDED`. Outputs: `<work>/logs/check/<path>.txt`.
- A path that does not pass: `$FSM inspect <run> --home <work>/.home/<path> --history` (the run id is in the output) shows each step, the failed check (`outputs`, `events`, `child`) and its message. A run left waiting has an answer that did not match an open request, or a trigger that never returned.
- `check.sh <work> claude` plays the agent states with the real CLI agent (slower; the agent works in an empty folder, see SKILL.md rule 3). Try it on one path through the agent states whose route does not depend on the agent's judgment, with the outside resources it needs given as parameters, and record the result in `RESULT.md`.
