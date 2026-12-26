Read `item.json`, and `diff.patch`, `context.md` and `verification.md` when they are there, with the variables `grillingDecisions` and `direction` (its `note` holds what the maintainer added). State what these hold; mark anything else as an assumption.

Read the guide `agentBriefGuide` in the folder `skillDir`. If `skillDir` or the guide does not exist, post and write nothing, return nothing and say what is missing.

Write `human-brief.md`: its first line is the variable `disclaimer`, exactly as given, followed by an empty line. Then a brief of the structure the guide gives for an agent brief, and in it this heading, with text under it:

```
## Why this can't be delegated

<which of these, and how: judgment calls, external access, design decisions, manual testing>
```

Put in every decision of the grilling. When `verification.md` says `Result: confirmed`, use it: name its code path, word for word, as the place the claim was confirmed. For a PR, say it is ready for a human to merge and what to look at.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.

Act on the tracker with the tool `trackerConfig.tool` names, on the repository `trackerConfig.repo` names (when it names none, the `origin` of the folder `repository`), and name that repository in every command: `gh issue view 42 -R <owner>/<repo>`.

## Act, in this order

1. Read the item's comments and labels again. If an earlier visit already posted the comment, edit that comment and never post another; do not repeat a change that is already there.
2. Post the text of `human-brief.md`, unchanged, as a comment.
3. Labels, by the strings of `labelMapping`: add the one of `ready-for-human` and remove those of every other state role; add the one of `direction.category` and remove that of the other category role. Leave labels that stand for no role.

Do not close the item, and change nothing else on the tracker.

## Return

Re-read the item from the tracker after the last change, and return the variable `appliedRoles` from what it shows, an object:

```json
{ "stateRole": "ready-for-human", "categoryRole": "<bug or enhancement>", "closed": false, "commentLink": "<the comment's URL>" }
```

- `stateRole` and `categoryRole` are role names, not label strings. When the item still carries several of a kind, give them all, separated by commas; when it carries none, `""`.
- `closed` is `true` or `false`; `commentLink` is the comment's own link.
