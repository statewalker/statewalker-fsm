Close the rejected enhancement with its explanation. The maintainer has confirmed it. `rejection-comment.md` already ends with the reference to the `.out-of-scope/` entry: a link when `pushApproved` is `true`, the path alone when it is `false`. Do not change it.

The tracker's repository is the one `trackerConfig` names; when it names none, take it from `git -C <repository> remote get-url origin`. Name it in every command (`gh … -R <tracker repository>`): your folder is not a repository. When `issueTracker` names another tool, use its equivalents. A PR takes `gh pr …`, an issue `gh issue …`. Post and change only item `itemNumber`.

**On a first visit**

1. Read the item: its labels, assignees, state and comments.
2. Post `rejection-comment.md` unchanged as one comment (`--body-file`), unless a comment with that text is already there.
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

Add to `applied` the field `"reference"`: the last line of the comment as read back, the one naming the entry.
