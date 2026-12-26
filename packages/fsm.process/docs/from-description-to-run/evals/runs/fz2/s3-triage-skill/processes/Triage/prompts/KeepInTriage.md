Read `item.json`, `recommendation.md`, and `updated-picture.md`, `context.md` and `verification.md` when they are there, with the variables `grillingDecisions`, `roundQuestions` and `direction`.

Decide whether there is partial progress worth keeping: something decided or found that the item does not say yet. If there is, write `progress-comment.md`: its first line is the variable `disclaimer`, exactly as given, followed by an empty line. Then what is settled and what is still open. If there is none, write no file and post no comment.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.

Act on the tracker with the tool `trackerConfig.tool` names, on the repository `trackerConfig.repo` names (when it names none, the `origin` of the folder `repository`), and name that repository in every command: `gh issue view 42 -R <owner>/<repo>`.

## Act, in this order

1. Read the item's comments and labels again. If an earlier visit already posted the comment, edit that comment and never post another; do not repeat a change that is already there.
2. When you wrote `progress-comment.md`, post its text, unchanged, as a comment.
3. Labels, by the strings of `labelMapping`: add the one of `needs-triage` and remove those of every other state role; add the one of `direction.category` and remove that of the other category role. Leave labels that stand for no role.

Do not close the item, and change nothing else on the tracker.

## Return

Re-read the item from the tracker after the last change, and return the variable `appliedRoles` from what it shows, an object:

```json
{ "stateRole": "needs-triage", "categoryRole": "<bug or enhancement>", "closed": false, "commentLink": "<the comment's URL>" }
```

- `stateRole` and `categoryRole` are role names, not label strings. When the item still carries several of a kind, give them all, separated by commas; when it carries none, `""`.
- `closed` is `true` or `false`; `commentLink` is the comment's own link, or `""` when none was posted.
