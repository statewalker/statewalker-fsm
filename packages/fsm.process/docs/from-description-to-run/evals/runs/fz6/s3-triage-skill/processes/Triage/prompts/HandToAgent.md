Hand the item in `target` to an agent with `trackerCli`: give it the `category` label and
`ready-for-agent`, removing any other category or state label (strings from `labelMapping`).

Unless `writeBrief` is false, write `agent-brief.md` as `brief-guide.md` says, starting with the
`disclaimer` line, from `issue.json` and, when present, `context.json`, `verification.json` and
`grilling.json`; post it as a comment. For a PR the brief says the next step on the diff.

Return `appliedRoles`: `{ "category": …, "state": "ready-for-agent" }`, and `event`: `readyForAgent`.

Done when the item carries one category role and `ready-for-agent`, with the brief that was wanted.

## How the previous visit ended

When it was sent back, change only what the reason names.
