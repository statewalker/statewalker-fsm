The maintainer ordered this move and confirmed `overridePlan`: `removeStateRoles`, `addStateRoles`, `comment`, `close`. Do exactly that, without evaluating the item or questioning the order.

When `overridePlan.comment` holds text, write `override-comment.md`: its first line is the variable `disclaimer`, exactly as given, followed by an empty line. Then that text, word for word, and nothing else. When it is empty, write no file and post no comment.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.

Act on the tracker with the tool `trackerConfig.tool` names, on the repository `trackerConfig.repo` names (when it names none, the `origin` of the folder `repository`), and name that repository in every command: `gh issue view 42 -R <owner>/<repo>`. If the item cannot be reached, write no file, return nothing and say so.

## Act, in this order

1. Read the item's comments and labels again. If an earlier visit already posted the comment, edit that comment and never post another; do not repeat a change that is already there.
2. When you wrote `override-comment.md`, post its text, unchanged, as a comment.
3. Labels, by the strings of `labelMapping`: add the one of `requestedState` and remove those of every other state role. Leave the category labels and every other label.
4. When `overridePlan.close` is `true`, close the item, unless it is closed already.

## Return

Re-read the item from the tracker after the last change, and return the variable `appliedRoles` from what it shows, an object:

```json
{ "stateRole": "<requestedState>", "categoryRole": "<bug, enhancement, or empty>", "closed": <true or false>, "commentLink": "<the comment's URL>" }
```

- `stateRole` and `categoryRole` are role names, not label strings. When the item still carries several of a kind, give them all, separated by commas; when it carries none, `""`.
- `closed` is `true` or `false`; `commentLink` is the comment's own link, or `""` when none was posted.
