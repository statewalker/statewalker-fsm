Act on the tracker with the tool `trackerConfig.tool` names, on the repository `trackerConfig.repo` names (when it names none, the `origin` of the folder `repository`), and name that repository in every command: `gh issue view 42 -R <owner>/<repo>`.

Query the open items and sort them into three buckets. Change nothing on the tracker, no label either. If the tracker, the item or the folder `repository` cannot be reached, write no file, return nothing and say what is missing: never make up its content.

1. `unlabeled`: carries no state role: never triaged.
2. `needs-triage`: carries `needs-triage`.
3. `needs-info`: carries `needs-info`, and its reporter commented after the last triage notes (the comment with the heading `## Triage Notes`). Leave out a `needs-info` item without such a comment.

Find the roles through the label strings of `labelMapping`. When `trackerConfig.prsInScope` is `true`, include external PRs, `trackerConfig.external` saying who is external, and leave out a collaborator's PR; when it is `false`, include no PR.

Write `attention.md` with these three headings, each with its count, its items oldest first by creation date, one line each:

```
## Unlabeled (2)

- #42 [issue] 2026-01-05: <one-line summary>
- #50 [PR] 2026-01-13: <one-line summary>

## needs-triage (0)

None.

## needs-info with new reporter activity (0)

None.
```

Write the tag `[PR]` or `[issue]` on every line when PRs are in scope; otherwise it may be left out.

Return the variable `candidates`: the same items in the same order, `[]` when no item needs attention, each

```json
{ "number": "42", "type": "issue", "bucket": "unlabeled", "author": "<login>", "external": true, "date": "<creation date, ISO>", "summary": "<the summary of its line, word for word>" }
```

with `type` `issue` or `pr` and `bucket` `unlabeled`, `needs-triage` or `needs-info`.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.
