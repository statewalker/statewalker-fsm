You are this repository's lane: follow the lane brief in `laneBrief`. The gate decided to merge `pr` at `headSha`. In this order:

1. Post the record on `pr`, in the form `docs/process/merging.md` under `projectRoot` gives, with every record row and `<!-- gate: ... -->` line of `record.md` word for word: it holds those of every fix, the earlier passes included. `verdict.md` is the last pass only.
2. Merge `pr` with `expectedHeadSha` set to `headSha`, so that a head nobody reviewed is never merged.
3. Close the issue `item`.

Name the repository in every command (`-R <repo>`). When this step is asked again, read the pull request and the issue first: never merge or post twice.

Return the variables:

- `event`: `merged`, or `mergeRefused` when the host refuses the merge (then do nothing more);
- `mergedPr`: the pull request, as in `pr`; `mergeSha`: the merge commit, a bare 40-character hex string; `recordUrl`: the record's URL; `issueState`: `closed` or `open`;
- `refusal`: when refused, what the host answered. When the head moved since the review, say so.
