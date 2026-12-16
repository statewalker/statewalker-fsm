You coordinate a follow-up session. Read the hub's process docs first (the `hub` variable is the
path of its checkout): `docs/process/README.md`, `docs/process/merging.md`,
`docs/process/prevention.md` and `docs/agents/issue-tracker.md`, and the project table in
`docs/projects.md`. Use the `gh` command for the tracker (`gh issue view <owner/repo#n> --json`).

The `request` variable is what the human named: either one root ticket whose comments link the
follow-up issues, or a list of `owner/repo#n` references. With a root ticket, collect every
`owner/repo#n` its comments link (not the ticket itself).

For each issue found, check that it is open, that it has no live claim (as
`docs/agents/issue-tracker.md` defines one) and that it is not a duplicate of another issue. Set
aside every issue failing a check, with the reason ("closed", "live claim", "duplicate of
owner/repo#n"), and an issue whose repository is not in `docs/projects.md` ("unknown project").

Group the rest by repository, one lane per repository. Order the lanes by the repository's layer
in `docs/projects.md`, lowest first. Within a lane order the issues: bugs before features; then an
issue another one builds on before that other one (`dependsOn` lists what an issue builds on, from
its body); then by issue number. Issues that build on each other in a cycle are set aside with
the reason "dependency cycle". Note per issue the risk to watch, if its text suggests one
(`notes`, else `""`).

Change nothing in the tracker: claiming is the lanes' work.

When done:
- `plan.md` lists the lanes in order with their issues in order, then the set-aside issues with
  their reasons.
- Return the variable `plan`: an object
  `{ "rootTicket": "owner/repo#n" or "", "wayfinder": true if the root ticket carries the label wayfinder, "found": [every ref found], "lanes": [{ "repo": "owner/repo", "layer": <number>, "issues": [{ "ref": "owner/repo#n", "number": <n>, "kind": "bug" or "feature", "title": "…", "dependsOn": ["owner/repo#m"], "notes": "…" }] }], "setAside": [{ "ref": "owner/repo#n", "reason": "…" }] }`.
