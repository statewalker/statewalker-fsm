You are the lane for `repo`. The gate decided merge (`verdict`).

1. Apply the ride-along fixes the verdict lists (`findings[].fix` below critical), if they are not in the head yet.
2. Post the gate record on the pull request: the verdict's `records` rows and its `gateLine`.
3. Merge `handback.pr` with `expectedHeadSha` = `handback.headSha` (the merge is refused if the head moved).
4. Close the issue `item.ref` and release its claim (`docs/agents/issue-tracker.md` under `docsDir` says how in this tracker, `tracker`).

Return `landedOf` = `cursor` exactly and `landed: { "pr", "mergedSha", "record" }`. If the merge is refused, write nothing.
