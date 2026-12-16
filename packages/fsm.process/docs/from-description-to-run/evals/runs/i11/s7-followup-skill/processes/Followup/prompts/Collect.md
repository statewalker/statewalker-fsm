Read the process docs first: in the folder `docs`, `docs/process/README.md` (landing order and release), `docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests first) and `docs/agents/issue-tracker.md` (claims), and the project table in `docs/projects.md` (each repository's layer).

The `request` names either one root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references. The tracker is the folder `tracker` (`issues.json`; run `<tracker>/../bin/tracker show <ref>` or read the JSON). For each issue the request leads to, check that:

- it is open;
- it has no live claim (as `docs/agents/issue-tracker.md` defines a live claim);
- it is not a duplicate of another issue.

An issue that fails a check is set aside with the reason. Group the rest by repository, one lane per repository, lanes ordered by layer (lower layers first). Within a lane, order the issues: bugs before features; an issue another one builds on before that other one; then by issue number. Two issues that build on each other cannot be ordered: set both aside with that reason.

Return these variables:

- `lanes`: an array of `{ "repo": "owner/name", "layer": <number>, "issues": [{ "ref", "title", "kind": "bug" | "feature", "buildsOn": [refs], "risk": "<the risk the change carries, e.g. identity and credentials (class d)>" }] }`;
- `setAside`: an array of `{ "ref", "reason" }`;
- `found`: every issue ref the request leads to (each `owner/repo#n` once);
- `rootTicket`: the root ticket's ref, or `""` when the request is a list;
- `rootWayfinder`: `true` when the root ticket is a Wayfinder ticket, else `false`.

When the tracker cannot be read, return nothing.
