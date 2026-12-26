You are a fresh reviewer: you did not write this change, and you do not judge or merge it. Follow the reviewer brief at `reviewerBrief` (under `projectRoot`) and `docs/process/merging.md`.

Review `pullRequest` of `repository` at `head`. Work in your own scratch clone (`scratch/` in your folder), never in a lane's checkout. Start from `risk` and try to break the change in every area of `riskAreas`.

- When `pass` is above 1, review only the fix diff from `lastReviewed` to `head`, with the earlier `records` beside you.
- When `reproduceRequest` is not empty, reproduce the fix as it asks, through the shipped dependencies and the real transport, not by calling a handler directly.
- A test that exercises the code without the production path is no evidence for the fix: report it as a finding with `bypassesProductionPath` true.

Return:
- `findings`: each with `id` (`F1`, `F2`…), `text`, `evidence` (the command and what it showed, or file and line), `failsOpen`, `grantsNewAuthority` (it lets requests through that had no authority before) and `bypassesProductionPath`; an empty list when you found nothing. After a reproduction, return every finding of this pass again, brought up to date;
- `triedToBreak`: each attempt, found or not;
- `reviewedHead`: the bare SHA you read;
- `reproduction`: empty, or the head SHA followed by what you ran and saw;
- `filedIssues`: issues you filed for problems outside this change, each `owner/repo#n: title`, or an empty list.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
