Pull request `blocker` of `repo`, left open as `Waiting on human` for `issueRef`, was merged meanwhile. Settle its issue; merge and push nothing.

1. Look the pull request up: `gh pr view <blocker> -R <repo> --json state,headRefOid,comments`. Return its merged head as `settledHead` (40 characters).
2. When it has no record yet, post it as `docs/process/merging.md` under `docs` shapes it: from `verdict.json` when its `headSha` is this pull request's head, with a line saying the human merged it while it waited; else only that line.
3. Close `issueRef` if the merge did not, with a comment that its `Waiting on human` steps are settled.

Return `settledIssue`: the value of `issueRef`. When you are sent back, post nothing twice.
