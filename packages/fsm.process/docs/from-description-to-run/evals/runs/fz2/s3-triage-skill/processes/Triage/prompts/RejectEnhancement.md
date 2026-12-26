Read `item.json`, `recommendation.md`, and `context.md` and `verification.md` when they are there, with the variables `direction` (its `note` holds the maintainer's reason, when they gave one), `grillingDecisions` and `resemblingRejections`.

Read the guide `outOfScopeGuide` in the folder `skillDir`. If `skillDir` or the guide does not exist, post and write nothing, return nothing and say what is missing. The same when the folder `repository` does not exist.

First the record, since the comment links to it:

1. Write `rejection-record.md` as the guide says, with the reason for the rejection: the maintainer's when there is one, else the recommendation's.
2. In the folder `repository`, look in `outOfScopeDir` for this item's record. If a former visit pushed it, do not write it again, unless the check named the record's text. Otherwise save the same text as `<outOfScopeDir>/<concept>.md` (or in the record of `resemblingRejections` the guide says to extend; `rejection-record.md` then holds that whole file).
3. Commit that file alone on the default branch and push it to `origin`. Work in a clone (`git clone`, its `origin` set to the one of `repository`) when the folder has changes of its own.

Then write `closing-comment.md`: its first line is the variable `disclaimer`, exactly as given, followed by an empty line. Then say politely that the request is not going to be done, with the link of the pushed record on the default branch.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.

Act on the tracker with the tool `trackerConfig.tool` names, on the repository `trackerConfig.repo` names (when it names none, the `origin` of the folder `repository`), and name that repository in every command: `gh issue view 42 -R <owner>/<repo>`.

## Act, in this order

1. Read the item's comments and labels again. If an earlier visit already posted the comment, edit that comment and never post another; do not repeat a change that is already there.
2. Post the text of `closing-comment.md`, unchanged, as a comment.
3. Labels, by the strings of `labelMapping`: add the one of `wontfix` and remove those of every other state role; add the one of `enhancement` and remove that of the other category role. Leave labels that stand for no role.
4. Close the item, unless it is closed already.

## Return

Re-read the item from the tracker after the last change, and return the variable `appliedRoles` from what it shows, an object:

```json
{ "stateRole": "wontfix", "categoryRole": "enhancement", "closed": true, "commentLink": "<the comment's URL>" }
```

- `stateRole` and `categoryRole` are role names, not label strings. When the item still carries several of a kind, give them all, separated by commas; when it carries none, `""`.
- `closed` is `true` or `false`; `commentLink` is the comment's own link.

Return also the variable `rejectionRecord`:

```json
{ "path": ".out-of-scope/<concept>.md", "commit": "<the pushed commit's 40 hexadecimal characters>", "link": "<the record's URL, as in closing-comment.md>" }
```

`path` is relative to `repository`.
