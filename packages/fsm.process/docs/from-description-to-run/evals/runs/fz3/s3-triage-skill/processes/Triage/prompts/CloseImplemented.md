Close the item: what it asks for already exists. The maintainer has agreed. Write nothing to `.out-of-scope/`: that folder is for rejected requests, not built ones.

The tracker's repository is the one `trackerConfig` names; when it names none, take it from `git -C <repository> remote get-url origin`. Name it in every command (`gh … -R <tracker repository>`): your folder is not a repository. When `issueTracker` names another tool, use its equivalents. A PR takes `gh pr …`, an issue `gh issue …`. Post and change only item `itemNumber`.

**On a first visit**

1. Read the item: its labels, assignees, state and comments.
2. Post `closing-comment.md` unchanged as one comment (`--body-file`), unless a comment with that text is already there.
3. Set the labels with `labelMapping`: add the label of `category` and of `targetState`, remove those of the other category and of every other state role. Leave all other labels and the assignees as they are.
4. Close the item as not planned.
5. Read the item again.

**When the section on how the previous visit ended gives a reason starting with `Check: `**, the changes were already made: post no comment and change nothing. Read the item again and correct the record only. If the tracker itself holds something else than expected, record what it holds.

Return `applied`, a JSON object read back from the tracker after the changes, never from memory:

```json
{
  "labels": ["<every label on the item>"],
  "assignees": ["<login>"],
  "state": "<open or closed>",
  "comment": "<link of the comment posted, or none>",
  "commentStart": "<first line of that comment as read back>"
}
```

If the item cannot be read, change nothing and return nothing.

Add to `applied` the field `"outOfScopeEntries"`: the files that `git -C <repository> status --porcelain -- .out-of-scope` lists and that name this item, `[]` when there is none.
