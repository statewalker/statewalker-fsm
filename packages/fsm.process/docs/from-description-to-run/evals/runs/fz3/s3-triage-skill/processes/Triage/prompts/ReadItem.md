Read item `itemNumber` in full from the issue tracker. Only read: change nothing on it.

The tracker's repository is the one `trackerConfig` names; when it names none, take it from `git -C <repository> remote get-url origin`. Name it in every command (`gh … -R <tracker repository>`): your folder is not a repository. When `issueTracker` names another tool, use its equivalents. A PR takes `gh pr …`, an issue `gh issue …`. Resolve the number to an issue or a PR as `trackerConfig` says. An item named by its number is read whoever wrote it, a collaborator's PR too. Read every comment, and for a PR the whole diff.

Write `item.json`:

```json
{
  "number": 42,
  "type": "issue",
  "title": "", "url": "", "body": "",
  "author": "<login>", "assignees": ["<login>"], "labels": ["<label name as on the tracker>"],
  "state": "open", "createdAt": "<ISO date>", "updatedAt": "<ISO date>",
  "comments": [{ "author": "<login>", "createdAt": "<ISO date>", "body": "" }]
}
```

`type` is `issue` or `pr`; a PR also has `"diff"`, its text. Copy texts as they are, never summarised.

Return:

- `stateRoles`: a JSON list of the canonical names (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) whose label in `labelMapping` the item carries; `[]` when none. List all of them, even when they conflict: the maintainer settles that.
- `hasTriageNotes`: `true` when a comment holds triage notes (`## Triage Notes`), else `false`.
- `reporterReplied`: `true` when the item's author commented after the last triage notes, else `false`.

If the item does not exist or the tracker cannot be reached, write nothing and return nothing.
