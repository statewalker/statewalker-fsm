Apply the `needs-triage` label (its tracker string from `labelMapping`) to the item in `target` with
`trackerCli`. Change nothing else.

Return `currentState`: `needs-triage`, and `event`: `evaluationStarted`.

Done when the item carries `needs-triage` as its only state role.

## How the previous visit ended

When it was sent back, change only what the reason names.
