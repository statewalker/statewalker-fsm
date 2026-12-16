Apply every fix of `verdict.fixes` to the pull request `pr` in `checkout`, on `branch`, as new commits (no force
push over reviewed commits). Tests first for each fix (`<workspace>/docs/process/prevention.md`). Push, then run CI
on the new head (`<workspace>/bin/forge ci`); a flake: re-run only the failed jobs and file the flake.

Return `headSha` (the new head, a bare 40-character hex string), `fixCi` (`green` or `red`) and, when red for a
reason that is not a flake, `blocker` with the exact steps a human must take.
