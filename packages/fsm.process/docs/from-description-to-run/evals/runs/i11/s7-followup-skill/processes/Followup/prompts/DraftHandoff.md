Draft the checkpoint for the root ticket (`docs/agents/issue-tracker.md`, "Checkpoints").

`progress.md` is the comment, in this shape:

```
Progress:

| Issue | Pull request | Release |
| --- | --- | --- |
| owner/repo#n | #<pr> <merged / waiting / notStarted> | <release status and versions, or -> |

Waiting on human: 1. <ref>: <the exact steps the human must take>
Waiting on human: 2. ...
```

One table row per issue in `laneResults` and per issue in `setAsideList` (with its reason); one `Waiting on human:` line per item of `waiting`, numbered, naming the item's `ref`. With nothing waiting, write `Nothing waits on a human.` instead.

Write `handoff.md` only when the issues cannot hold what is left (`docs/process/handoffs.md`, "When to write a note"): for example a lane stopped with issues not started. It holds what the next session needs: the table of issue → pull request → release; the gate findings fixed before merging; every issue filed along the way; the numbered Waiting on human list. Link what the pull requests and issues already say rather than repeating it.

Return `noteNeeded`: `true` when you wrote `handoff.md`, else `false`.
