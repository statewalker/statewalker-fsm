Read the variables `verdict`, `handback`, `current`, `repo`, `origin`, `branch` and `docsDir` with `read_data`; read `docsDir/docs/process/prevention.md`.

The gate asked for a re-verification: fix every finding of `verdict.findings` judged `critical`, on the pull request `handback.pr`'s branch `branch`, in your clone (`git clone <origin> scratch/repo`, then check out `branch`). Write the test that shows each finding first, then the fix; push (a new commit, never an empty one) and wait for CI on the new head to go green (`gh pr checks <n> --repo <repo>`; on a flake re-run only the failed jobs and file the flake).

Return the variable `handback`: the same object with `headSha` the new bare 40-character head SHA and `ci` `"green"`.
Return the variable `filed`: refs of issues filed along the way, `[]` when none.

If CI on the new head will not go green, return no `handback`.
