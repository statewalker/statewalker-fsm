Claim every issue of every entry of `lanes` for this session, exactly as `docs/agents/issue-tracker.md` in the
`workspace` folder says; the claim names the session branch (`branch`). Before claiming an issue, read its comments
(`gh issue view <n> -R <owner/repo> --comments`): when someone else holds a live claim, do not claim it. When this
session's claim is already there, do not post it again. Name the repository with `-R` in every command.

Return `claims`, one entry per issue: `ref`, `held` (true when this session holds the claim) and `detail` (the claim
comment's URL, or who holds it).
