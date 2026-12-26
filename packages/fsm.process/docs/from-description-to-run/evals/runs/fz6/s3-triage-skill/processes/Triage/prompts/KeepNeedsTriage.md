With `trackerCli`, give the item in `target` the `category` label and `needs-triage`, removing any
other category or state label (strings from `labelMapping`).

When there is partial progress worth keeping (`verification.json`, `grilling.json`), write
`needs-triage-comment.md`, starting with the `disclaimer` line, and post it; otherwise write no
comment. `issue.json` holds the item.

Return `appliedRoles`: `{ "category": …, "state": "needs-triage" }`, and `event`: `needsTriage`.

Done when the item carries one category role and `needs-triage`.

## How the previous visit ended

When it was sent back, change only what the reason names.
