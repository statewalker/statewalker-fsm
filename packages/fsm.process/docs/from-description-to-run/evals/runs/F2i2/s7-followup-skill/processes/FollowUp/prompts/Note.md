Write the handoff note as `handoff.md`, from `summary.md` and `leftOver`. Keep it to what the next session needs to continue, and link what the pull requests and issues already say. It holds:

- `## Issues`: the table issue, pull request, release;
- `## Gate findings fixed before merging`;
- `## Issues filed along the way`;
- `## Waiting on human`: the numbered list, with the exact steps;
- what `leftOver` says.

Then copy it into the `handoffs/` folder of its subject in the checkout `docs` names (`docs/process/handoffs.md` says which and how to name it), commit it on `sessionBranch` in the session's root pull request and push. Comment one line on `rootTicket` linking it (none when `rootTicket` is empty).

Return `noteUrl` (the committed note's URL) and `event`: `noteWritten`. Write `handoff.md` on every round; read it before rewriting it, and post no second comment.
