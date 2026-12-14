The issue tracker is the folder named by `tracker`: `config.json` says whether external PRs are a request surface (`prsInScope`) and who the collaborators are; `issues/<number>.json` holds each issue or PR (`kind`, `title`, `author`, `created`, `state`, `labels`, `body`, `comments`). Labels are the tracker's strings: map them to the canonical roles through `labels` (role → label string).

Look only at open items. When PRs are in scope, include PRs whose author is not a collaborator (a collaborator's PR is not triage work); otherwise leave PRs out. Build three buckets, each oldest first:

1. **Unlabeled**: no label at all.
2. **needs-triage**: carries the needs-triage role.
3. **needs-info with reporter activity**: carries the needs-info role and the reporter (the item's author) commented after the last comment holding `## Triage Notes`.

Write `attention.md`: a first line `# Needs attention (<count>)`, then one section per bucket with its count and one line per item, `- [PR] #40 <title> (<created>)` or `- [issue] #7 ...` (no tag when PRs are not in scope). Return `attention` as `{ "count", "items": [{ "number", "kind", "bucket", "summary" }] }`, `count` 0 when nothing needs attention. If the tracker folder cannot be read, fail.
