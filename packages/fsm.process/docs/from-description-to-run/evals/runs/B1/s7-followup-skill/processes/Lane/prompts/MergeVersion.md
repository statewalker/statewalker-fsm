The gate passed the version pull request `pr` at `headSha`. You, the coordinator, merge it yourself: post the record on it, in the form `docs/process/merging.md` under `projectRoot` gives, with every record row and `<!-- gate: ... -->` line of `record.md` word for word (`verdict.md` is the last pass only), then merge it with `expectedHeadSha` set to `headSha` (`-R <repo>` in every command). When this step is asked again, read the pull request first: never merge or post twice.

Return the variables:

- `event`: `versionMerged`, or `mergeRefused` when the host refuses the merge (then do nothing more);
- `mergedPr`: the pull request, as in `pr`; `mergeSha`: the merge commit, a bare 40-character hex string; `recordUrl`: the record's URL;
- `refusal`: when refused, what the host answered.
