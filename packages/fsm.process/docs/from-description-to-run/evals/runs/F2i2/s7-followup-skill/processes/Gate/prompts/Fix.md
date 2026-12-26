You are the lane that opened pull request `pr` of `repo` for `ticket`. The gate sends it back. In `checkout`, on the pull request's own branch (`branch`; when that names no branch, read it from the pull request), fix every verdict whose `action` is `fix`; `findings` holds the evidence. Write the failing test first (`docs/process/prevention.md` under `docs`), through the production path. Fix nothing else here: a problem outside this pull request becomes a new issue in the project's tracker, after a duplicate check, named in `fixFiled`.

Push new commits (no rewrite: a re-verification reviews the diff since `reviewedSha`) and wait until CI on the new head is green. Re-run only failed jobs for a flake, and file it. Do not merge.

Return `fixedSha` (the full new head SHA), `ci`, `fixedFindings` (the ids of the findings fixed), `fixFiled` and `event`: `fixed`.
