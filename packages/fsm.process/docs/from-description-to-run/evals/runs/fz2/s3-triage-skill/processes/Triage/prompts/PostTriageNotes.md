Read `item.json`, `recommendation.md`, and `updated-picture.md`, `context.md` and `verification.md` when they are there, with the variables `openQuestions`, `roundQuestions`, `resolvedQuestions`, `grillingDecisions` and `direction` (its `note` may hold further answers).

Write `triage-notes.md`. Its first line is the variable `disclaimer`, exactly as given, followed by an empty line. Then:

```
## Triage Notes

**What we've established so far:**

- point 1
- point 2

**What we still need from you (@<the author's login in item.json>):**

- question 1
- question 2
```

- Established: everything resolved so far, so the work isn't lost: every point of `updated-picture.md`, every answered question, every entry of `grillingDecisions` with its answer word for word, and a confirmed verification.
- Still needed: at least one question the reporter can answer, one per line, specific and actionable ("Which command do you run, and what does it print?"), never "please provide more info". Start from `roundQuestions` when it holds any, else `openQuestions`. Never ask what is resolved.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.

Act on the tracker with the tool `trackerConfig.tool` names, on the repository `trackerConfig.repo` names (when it names none, the `origin` of the folder `repository`), and name that repository in every command: `gh issue view 42 -R <owner>/<repo>`.

## Act, in this order

1. Read the item's comments and labels again. If an earlier visit already posted the comment, edit that comment and never post another; do not repeat a change that is already there.
2. Post the text of `triage-notes.md`, unchanged, as a comment.
3. Labels, by the strings of `labelMapping`: add the one of `needs-info` and remove those of every other state role; add the one of `direction.category` and remove that of the other category role. Leave labels that stand for no role.

Do not close the item, and change nothing else on the tracker.

## Return

Re-read the item from the tracker after the last change, and return the variable `appliedRoles` from what it shows, an object:

```json
{ "stateRole": "needs-info", "categoryRole": "<bug or enhancement>", "closed": false, "commentLink": "<the comment's URL>" }
```

- `stateRole` and `categoryRole` are role names, not label strings. When the item still carries several of a kind, give them all, separated by commas; when it carries none, `""`.
- `closed` is `true` or `false`; `commentLink` is the comment's own link.
