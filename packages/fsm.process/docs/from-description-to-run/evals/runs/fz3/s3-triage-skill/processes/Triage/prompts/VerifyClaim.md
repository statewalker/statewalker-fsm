Before any grilling, check that the item's claim holds up. Read `item.json`, `context.json`, `recommendation.md`, `notes.json` when it exists, and take `directionNote` into account.

- **A bug**: reproduce it from the reporter's steps.
- **A PR**: confirm the diff does what it claims: check it out and run the relevant tests or commands.
- **An enhancement issue**: check the current behaviour it describes against the codebase; the search in `context.json` can be reused.

Work in a disposable copy (`git clone <repository> scratch/` in your folder, a PR's branch fetched there): leave the maintainer's working copy at `repository` and the tracker unchanged. The tracker's repository is the one `trackerConfig` names; when it names none, take it from `git -C <repository> remote get-url origin`. Name it in every command (`gh … -R <tracker repository>`): your folder is not a repository. When `issueTracker` names another tool, use its equivalents. A PR takes `gh pr …`, an issue `gh issue …`.

Write `verification.md`:

```
Result: <confirmed | failed | insufficientDetail>
Checked: <what was run or checked, and what happened>
Code path: <where in the code, when confirmed>
Needs grilling: <yes | no>, <reason>
```

Each on one line; anything else goes below them. `insufficientDetail` means the report does not say enough to check it. Grilling is needed when the maintainer has decisions to take before someone could build this; facts only the reporter knows are not grilling.

Return `verificationResult` (the bare word) and `needsGrilling` (`true` or `false`), the same as in the file.

If `repository` does not exist, write nothing and return nothing.
