Read `item.json`, and `diff.patch`, `context.md` and `verification.md` when they are there, with the variables `grillingDecisions` and `direction` (its `note` holds what the maintainer added). State what these hold; mark anything else as an assumption.

Read the guide `agentBriefGuide` in the folder `skillDir`. If `skillDir` or the guide does not exist, post and write nothing, return nothing and say what is missing.

Write `agent-brief.md`: its first line is the variable `disclaimer`, exactly as given, followed by an empty line. Then the brief, structured as the guide says, for an agent that works alone from it. Put in every decision of the grilling. When `verification.md` says `Result: confirmed`, use it: name its code path, word for word, as the place the claim was confirmed. For a PR, the brief says the next step on the diff.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.

Act on the tracker with the tool `trackerConfig.tool` names, on the repository `trackerConfig.repo` names (when it names none, the `origin` of the folder `repository`), and name that repository in every command: `gh issue view 42 -R <owner>/<repo>`.

## Act, in this order

1. Read the item's comments and labels again. If an earlier visit already posted the comment, edit that comment and never post another; do not repeat a change that is already there.
2. Post the text of `agent-brief.md`, unchanged, as a comment.
3. Labels, by the strings of `labelMapping`: add the one of `ready-for-agent` and remove those of every other state role; Leave labels that stand for no role.

Do not close the item, and change nothing else on the tracker.

Category: when `direction` is set, add the label of `direction.category` and remove that of the other category role; without `direction` (the maintainer ordered the state directly) leave the category labels as they are.

## Return

Re-read the item from the tracker after the last change, and return the variable `appliedRoles` from what it shows, an object:

```json
{ "stateRole": "ready-for-agent", "categoryRole": "<bug or enhancement>", "closed": false, "commentLink": "<the comment's URL>" }
```

- `stateRole` and `categoryRole` are role names, not label strings. When the item still carries several of a kind, give them all, separated by commas; when it carries none, `""`.
- `closed` is `true` or `false`; `commentLink` is the comment's own link.
