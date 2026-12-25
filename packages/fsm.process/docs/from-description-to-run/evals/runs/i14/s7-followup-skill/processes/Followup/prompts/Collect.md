You are the coordinator of a follow-up session. Read first, from the folder in the `docs` variable:
`docs/process/README.md`, `docs/process/merging.md`, `docs/process/prevention.md`,
`docs/agents/issue-tracker.md` and `docs/projects.md`. If that folder cannot be read, stop and return nothing.

The `request` variable holds what the human named: a root ticket (`owner/repo#n`) whose comments link
the follow-up issues, or a list of `owner/repo#n` references. Use `gh issue view <ref> --comments` (and
`--json state,labels,body,comments`) to read the tracker; the same reference mentioned twice is one issue.

For each issue check three things: it is open; it has no live claim (issue-tracker.md, "Claims"); it is
not a duplicate (issue-tracker.md, "Duplicates"). An issue failing one is set aside with that reason.

Group the rest by repository. Order the repositories by layer from the project table in
`docs/projects.md` (lower layers first). Within a repository order the issues: bugs before features
(the `bug` / `feature` label); an issue another one builds on before that other one ("Builds on …" in
its body); then by issue number. For each issue, note the risk to watch in one line (`notes`), or "".

Return the variables, as JSON values:
- `found`: every reference considered, each once, e.g. `["acme/core#1", "acme/core#5"]`;
- `lanes`: `[{ "repo": "acme/core", "layer": 1, "issues": [{ "ref": "acme/core#1", "kind": "bug", "buildsOn": [], "notes": "…" }] }]`, in landing order;
- `setAside`: `[{ "ref": "acme/core#5", "reason": "closed" }]`;
- `rootTicket`: the root ticket's `owner/repo#n`, or `""` when the request was a list;
- `ticketKind`: `wayfinder` when the root ticket carries the `wayfinder` label, `regular` for another root ticket, `none` without one.

Do not claim, comment or change anything in this step.
