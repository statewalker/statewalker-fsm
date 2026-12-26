List the items the `wanted` variable asks for, from the tracker the `trackerConfig` variable names.
Role names below are canonical: the tracker's label strings are in `labels`. Only read the tracker;
change nothing on it. Name the repository or project of `tracker` in every command.

When `wanted` is `attention`, return three sections, in this order, each kept even when empty:

1. `Unlabeled`: never triaged.
2. `needs-triage`: evaluation in progress.
3. `needs-info with reporter activity`: carries needs-info and the reporter has been active since
   the last triage notes.

Otherwise return one section holding the list `wanted` describes, titled after it.

List open items. When `pullRequests` is true, include pull requests, but only external ones, as
`externalAuthors` defines them (a collaborator's in-flight PR is not triage work). Otherwise list
issues only.

Return the variable `sections`: `[{ "title", "items": [{ "number", "kind": "issue" | "pr",
"title", "summary", "createdAt" }] }]`. Order each section oldest first. `summary` is one line saying
what the item is about. `createdAt` is the tracker's creation time (ISO 8601, UTC).

If the tracker cannot be reached, submit nothing.
