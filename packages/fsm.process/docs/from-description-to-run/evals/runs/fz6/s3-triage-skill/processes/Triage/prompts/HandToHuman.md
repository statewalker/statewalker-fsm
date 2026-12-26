Write `agent-brief.md` with the structure `brief-guide.md` gives, starting with the `disclaimer` line,
and say why the work cannot be delegated to an agent (judgment calls, external access, design
decisions, manual testing). Use `issue.json` and, when present, `context.json`, `verification.json`
and `grilling.json`.

With `trackerCli`, give the item in `target` the `category` label and `ready-for-human`, removing any
other category or state label (strings from `labelMapping`), and post the brief as a comment.

Return `appliedRoles`: `{ "category": …, "state": "ready-for-human" }`, `notDelegatedBecause` (the
reason, in the words the brief uses), and `event`: `readyForHuman`.

Done when the item carries one category role and `ready-for-human`, with a brief giving the reason.

## How the previous visit ended

When it was sent back, change only what the reason names.
