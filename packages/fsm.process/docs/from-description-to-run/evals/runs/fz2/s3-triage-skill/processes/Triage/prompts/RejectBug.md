Read `item.json`, `recommendation.md`, and `context.md` and `verification.md` when they are there, with the variables `direction` (its `note` holds the maintainer's reason, when they gave one) and `grillingDecisions`.

Write `closing-comment.md`: its first line is the variable `disclaimer`, exactly as given, followed by an empty line. Then thank the reporter and explain politely why the bug will not be acted on: the maintainer's reason when there is one, else what the recommendation or the verification found. Never invent a reason.

Write nothing to the project's knowledge base of rejections: it holds enhancements only.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.

Act on the tracker with the tool `trackerConfig.tool` names, on the repository `trackerConfig.repo` names (when it names none, the `origin` of the folder `repository`), and name that repository in every command: `gh issue view 42 -R <owner>/<repo>`.

## Act, in this order

1. Read the item's comments and labels again. If an earlier visit already posted the comment, edit that comment and never post another; do not repeat a change that is already there.
2. Post the text of `closing-comment.md`, unchanged, as a comment.
3. Labels, by the strings of `labelMapping`: add the one of `wontfix` and remove those of every other state role; add the one of `bug` and remove that of the other category role. Leave labels that stand for no role.
4. Close the item, unless it is closed already.

## Return

Re-read the item from the tracker after the last change, and return the variable `appliedRoles` from what it shows, an object:

```json
{ "stateRole": "wontfix", "categoryRole": "bug", "closed": true, "commentLink": "<the comment's URL>" }
```

- `stateRole` and `categoryRole` are role names, not label strings. When the item still carries several of a kind, give them all, separated by commas; when it carries none, `""`.
- `closed` is `true` or `false`; `commentLink` is the comment's own link.
