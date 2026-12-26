Claim every issue of `lanes` for this session, exactly the way `docs/agents/issue-tracker.md` under the folder `project` says.

For each issue, look at it again first (`gh issue view <n> -R <owner/repo> --comments`). When this session's claim is already on it, keep that one. When someone else took a live claim meanwhile, leave the issue alone: its status is `taken`. Otherwise claim it (`-R <owner/repo>` in every command). Where a claim names a branch, it is `sessionBranch`.

Return the variables:

- `event`: `claimed`, or `nothingToDo` when every issue was taken by someone else.
- `claims`: one entry per issue, `{ ref, status, url }`: `ref` as `owner/repo#n`; `status` `claimed` or `taken`; `url` the link of the claim comment, yours or theirs.
