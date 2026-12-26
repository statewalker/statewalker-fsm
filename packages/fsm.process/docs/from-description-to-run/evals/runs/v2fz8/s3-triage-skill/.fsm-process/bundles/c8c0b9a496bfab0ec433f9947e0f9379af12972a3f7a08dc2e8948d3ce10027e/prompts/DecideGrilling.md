Read `itemContent`, `direction`, `grilling`, `verification`, `resolvedQuestions`, `openQuestions` and `codebaseFindings` with `read_data`.

List what is still open in the request: the earlier `openQuestions`, the details `verification.missing` names, and what the directed state depends on but the item does not say. Leave out what is resolved.

Return `openQuestions`, empty when nothing is open.

Return the variable `event`, one of:

- `needed`: `grilling` is `asked`; or it is not `ruledOut`, the directed state is `ready-for-agent` or `ready-for-human`, and something that outcome depends on is still open.
- `notNeeded`: in every other case: `grilling` is `ruledOut`; or it was not asked for, and nothing is open or the direction is `needs-info`, `wontfix` or `needs-triage`.
