Read the variables `lanes`, `docs` and `branch` with `read_data`, then `<docs>/docs/agents/issue-tracker.md` for how a session claims an issue.

Claim every issue of every lane on the tracker with the `gh` CLI, naming the repository in every command (`gh issue comment <n> -R <owner/repo> --body "..."`), using the claim the document defines and the session branch `branch` as the session's name. Claim each issue once: before posting, read the issue's comments and skip one already carrying this session's claim.

Return the variable `claims`: `{ "claimed": ["owner/repo#n", ...], "refused": [{ "ref": "owner/repo#n", "reason": "what the tracker answered" }] }`, `claimed` listing only issues whose claim comment the tracker now shows.
