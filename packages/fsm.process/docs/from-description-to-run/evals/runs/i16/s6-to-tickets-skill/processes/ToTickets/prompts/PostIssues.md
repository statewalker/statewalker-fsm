Read the variables `issueDrafts`, `trackerRepo`, `readyLabel` and `reference` with `read_data`. Each draft has `n`, `title`, `body` and `blockedBy` (the `n` of the drafts that block it). Name the repository in every command: `gh … -R <trackerRepo>`, `gh api repos/<trackerRepo>/…`.

If `## How the previous visit ended` below says the record was wrong, the issues already exist: do not create any again. Re-read the tracker (`gh issue view <number> -R <trackerRepo>`, `gh api repos/<trackerRepo>/issues/<number>/dependencies/blocked_by`) and return a corrected record only.

Otherwise publish one issue per draft, in number order (blockers first), so each one's blockers already have real issue numbers:
1. Find out whether the tracker has native blocking links: `gh api repos/<trackerRepo>/issues/<number>/dependencies/blocked_by` on an existing issue answers a list where it has them and `Not Found` where it does not.
2. Create the issue: `gh issue create -R <trackerRepo> --title "<title>" --body-file <file> --label <readyLabel>`. Without native links, append to the body a `## Blocked by` section with one `- #<number>` line per blocking issue, or `- None (can start immediately)`; with native links, leave that section out.
3. With native links, link each blocker: `gh api -X POST repos/<trackerRepo>/issues/<number>/dependencies/blocked_by -F issue_id=<the blocker's id from gh api repos/<trackerRepo>/issues/<blocker number> --jq .id>`.
4. When `reference` is an issue number (`#12`), make the new issue its sub-issue: `gh api -X POST repos/<trackerRepo>/issues/<parent>/sub_issues -F sub_issue_id=<the new issue's id>`.

Never close, edit or comment on the parent issue or any issue you did not create.

Write `posted.md`: one line per created issue, `#<number> <title> (blocked by: #<a>, #<b> | none)`.

Return the variable `edges`: the bare word `native` or `text`.

Return the variable `issues`: a JSON array, one object per draft: `{ "n": <the draft's n>, "number": <the issue number>, "blockedBy": [<the blocking issues' numbers>], "parent": <the parent issue's number, only when reference is an issue> }`.

If the tracker cannot be reached or refuses to create an issue, return what exists so far in `issues` and say so in `posted.md`.
