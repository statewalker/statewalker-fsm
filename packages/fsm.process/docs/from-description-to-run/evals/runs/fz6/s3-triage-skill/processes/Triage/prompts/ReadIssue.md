Read the item in `target` with `trackerCli`: body, comments, labels, author, dates, and the diff for a
PR. Change nothing on the tracker.

Write `issue.json` with the keys `body`, `comments` (each `{ "author", "body", "date" }`), `labels`,
`author`, `dates`, `stateRoles` (the canonical state roles its labels map to through `labelMapping`,
possibly empty), `reporterReplied` (true when the reporter has written since the last triage notes,
otherwise false), and `diff` for a PR.

Also copy the two guides verbatim: the file at `agentBriefGuide` to `brief-guide.md`, the file at
`outOfScopeGuide` to `out-of-scope-guide.md`. When a file cannot be read, write no copy of it; never
invent its content.

Return `currentState`: `conflict` when `stateRoles` holds several, the one role when it holds one,
`none` when empty. Return `event`: `issueRead`.

Done when `issue.json` holds the item and `currentState` matches its state roles.

## How the previous visit ended

When it was sent back, change only what the reason names.
