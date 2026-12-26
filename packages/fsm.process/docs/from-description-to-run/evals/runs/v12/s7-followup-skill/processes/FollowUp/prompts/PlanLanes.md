Write the lane brief and plan one lane per prepared repository.

Read with `read_data`: `orderedLanes`, `repositoryRecords`, `skillFolder`, `laneBriefTemplate`, `laneBatchSize`, `sessionBranch`. Read the file `laneBriefTemplate` in `skillFolder`.

1. Write `lane-brief.md` from that template.
2. For each repository of `repositoryRecords`, make one `lanePlans` entry:
   - `repository`, `layer`, `issues`: as in `orderedLanes`, the issues in the same order;
   - `checkout`, `releaseMechanics`: as recorded;
   - `branchName`: `sessionBranch`, the one branch name of the repository;
   - `notes`: per-issue notes, such as the risk to watch or "first publish needed", and every deferred bug of the repository by its reference. A deferred bug is context only: never add it to the lane's issues;
   - `batches`: the issues split into sequential batches when the lane is too long for one agent's context (about `laneBatchSize` issues is the guide, your judgement), else one batch; the last batch owns the release;
   - `prompt`: the lane's prompt, naming the repository, the checkout (both written exactly), every issue reference, the notes and the batches.

No issue goes into two lanes.

Outputs:
- `lanePlans`
- `event` = `lanesPlanned`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the lane brief is written and every prepared repository has its plan and prompt.
