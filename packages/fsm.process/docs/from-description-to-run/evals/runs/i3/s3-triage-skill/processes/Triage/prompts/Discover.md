Query the issue tracker named by `tracker` (read its config: whether external PRs are in scope, who
counts as external). Present three buckets, oldest first:

1. **Unlabeled**: items with no triage role at all.
2. **needs-triage**: evaluation in progress.
3. **needs-info with reporter activity since the last triage notes**: the reporter commented after the
   last comment holding "## Triage Notes".

Roles are canonical names; the tracker's label strings come from `labelMap` (role → label). When PRs
are in scope, include *external* PRs only (a collaborator's in-flight PR is not triage work) and tag each
line `[PR]` or `[issue]`. Give each bucket's count and one line per item: `#n [issue] title (author, date)`.

Write `attention.md`, and return `buckets` = `{ unlabeled, needsTriage, needsInfo, items: ["#n", …] }`.
If the tracker cannot be read, stop with an error saying so.
