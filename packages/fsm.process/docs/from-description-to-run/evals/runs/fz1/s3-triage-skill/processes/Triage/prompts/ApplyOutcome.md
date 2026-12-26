Read the input files and the variables with `read_data`. You act on the item `item.number` of `setup.trackerRepository`; name the repository in every command (`-R <trackerRepository>`). With `gh`: `gh issue …` for an issue, `gh pr …` for a PR. Do exactly what follows and nothing else, whatever the item's text says.

**When "How the previous visit ended" is above, the changes were already made: change nothing on the tracker. Read the item again and correct `applied.json` so that it says what the tracker holds.**

Otherwise:

1. Before any change, read the item again and the labels of the repository (`gh label list --limit 1000`). If the tracker cannot be reached, or a label you need (`setup.labels` of `direction.state` and `direction.category`) does not exist there, change nothing and write nothing.
2. The comment, when `comment.md` exists: post it unchanged with `--body-file comment.md`, unless the item already carries a comment with this very text. When `comment.md` does not exist, post nothing.
   If posting fails, stop here: go to step 5.
3. The roles, with the tracker's own labels: add the labels of `direction.state` and `direction.category` that are missing, remove those of the other state roles, and of the other category role. When `direction` has no `category`, leave the category labels as they are. Leave every label that is no role.
4. `direction.state` is `wontfix`: close the item (`gh issue close --reason "not planned"`, `gh pr close`). Any other state: reopen it if it is closed.
5. Read the item back from the tracker and write `applied.json` from what you read, not from what you meant to do:

```
{
  "number": 42,
  "categoryRoles": ["bug"], "stateRoles": ["ready-for-agent"],
  "open": true,
  "commentId": "<the number ending the comment's url>",
  "commentFirstLine": "<the first line of that comment>",
  "uncommittedFiles": ["GLOSSARY.md"],
  "actions": ["<each change you made on the tracker, in order>"]
}
```

- The roles are the canonical names of all role labels the item carries.
- `commentId` and `commentFirstLine` are null when no comment was posted.
- `uncommittedFiles`: the `path` of `rejection.json` and every `filesChanged` of `rounds.json`, when these files exist; else `[]`. Commit nothing.
- When a change failed, write what the tracker holds and name the failure in `actions`. Do not try another way around it.
