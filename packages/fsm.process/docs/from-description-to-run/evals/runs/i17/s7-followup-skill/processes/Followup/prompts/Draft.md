Read the variables `results` (by repository: its `issues` with `state` merged, waitingOnHuman, notStarted or notDone, its `release`, `filed`, `gateFixes`, `end`), `ticket`, `asideList`, `docsDir` and `branchDeclined` with `read_data`, and `<docsDir>/agents/issue-tracker.md` ("Checkpoints") and `<docsDir>/process/handoffs.md` ("When to write a note").

Write `progress.md`, the checkpoint comment for the root ticket:

```
Progress:

| issue | pull request | release |
| --- | --- | --- |
| owner/repo#n | #<pr> <state> | <release status and versions> |

Waiting on human: <one line per item left, naming the issue or repository and the exact steps>
```

one table row per issue of `results`, one `Waiting on human:` line per item left: every issue not merged, every repository whose release is not `released` (an issue never started because its lane was blocked counts, so does a release held for a lower layer).

Return the variable `waiting`: a JSON array of the same items as strings, numbered in that order, each naming its issue or repository (`[]` when nothing is left).

Decide by `handoffs.md` whether the issues can hold what is left. Only when they cannot, write `handoff.md` with these headings, in this order: `## Issues` (a table issue → pull request → release), `## Gate fixes` (the gate findings fixed before merging), `## Issues filed` (every issue filed along the way), `## Waiting on human` (the numbered list `1. …`); link what the pull requests and issues already say rather than repeating it. Return `noteNeeded`: `true` when you wrote it, else `false`.

Write `report.md` for the human, its first line exactly `Blocked on you: <the number of waiting items>`, then what is blocked on them, then the rest (merged, released, set aside with reasons). Read a file before rewriting it.
