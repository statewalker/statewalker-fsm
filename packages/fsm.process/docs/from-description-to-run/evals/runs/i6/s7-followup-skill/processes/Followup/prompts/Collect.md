First read, under `docsDir`: `docs/process/README.md` (landing order and release), `docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests first) and `docs/agents/issue-tracker.md` (claims). The tracker is the folder `tracker`: `issues/<owner>__<repo>__<n>.json` per issue (fields `state`, `claim`, `duplicateOf`, `kind`, `dependsOn`, `labels`), `tickets/<owner>__<repo>__<n>.json` per root ticket (its `comments` link the follow-ups).

`request.issues` names a root ticket, whose comments link the follow-ups, or a list of `owner/repo#n` references. For each issue, check three things: it is open; it has no live claim; it is not a duplicate. An issue that fails one goes to `setAside` with the reason (`closed`, `live claim: <who>`, `duplicate of <ref>`).

Group the kept issues by repository. Order the repositories by layer, using the project table in `docs/projects.md` (lower layers first). Within a repository order the issues: bugs before features; an issue another one builds on (`dependsOn`) before that other one; then by issue number. If two issues build on each other (a cycle), set both aside with the reason `dependency cycle`.

Return:
- `lanes`: `[{ "repo": "owner/name", "layer": <n>, "issues": [{ "ref", "title", "kind", "notes" }] }]` in that order; `notes` holds the risk to watch or "first publish needed" when the issue says so.
- `setAside`: `[{ "ref", "reason" }]` (empty list when none).

Every named issue must sit in exactly one lane or in `setAside`. If the request names a ticket or issue that does not exist, or the tracker cannot be read, write nothing.
