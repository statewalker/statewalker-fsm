Before anything else, read the process docs in the `docs` folder: `process/README.md`, `process/merging.md`, `process/prevention.md` and `agents/issue-tracker.md`, and the project table in `projects.md`.

The tracker is the JSON file at the path in `tracker` (`issues` keyed by `owner/repo#n`). Collect the issues named in `scope`: the references in `scope.refs` (split on commas, spaces or new lines) plus every issue linked by `scope.rootTicket` (its `links`). If the root ticket is not in the tracker, stop and fail: write nothing.

For each issue check: it is open; it has no live claim; it is not a duplicate (`duplicateOf`). Any issue that fails a check, or is not in the tracker, is set aside with its reason.

Group the rest by repository (the part before `#`). Order the repositories by layer from `projects.md`, lowest first. Within a repository: bugs before features; an issue another one depends on (`dependsOn`) before that one; then by issue number.

Return:
- `lanes`: `[{ repo, layer, issues: [{ ref, number, title, kind, body, risk, locked, dependsOn }] }]`, copying each issue's fields from the tracker; `[]` when every issue was set aside;
- `setAside`: `[{ ref, reason }]`;
- `collect.md`: one line per lane (`- repo (layer n): ref, ref`) then one line per set-aside issue.
