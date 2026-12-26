Decide whether a handoff note is needed. Read `docs/process/handoffs.md` ("When to write a note") in `homeRepository`, then `progress.md` and `handoff.md`. A note is written only when the issues and pull requests cannot hold what is left.

When they can: write nothing, comment nothing, and return `event` `noteNotNeeded` with `whyNoNote`, one sentence saying where what is left is held.

When they cannot:

1. In `homeRepository`, on the branch `sessionBranch` (the session's root pull request), write the note in the `handoffs/` folder of its subject. It holds everything `handoff.md` holds: the table, the gate findings fixed before merging, the issues filed, the numbered Waiting on human list. Add only what the next session needs to continue, and link what the pull requests and issues already say. Commit it and push the branch.
2. When `rootTicket` is not empty, comment one line on it linking the note, with the note's path in the line.

Return `event` `noteLinked`, `notePath` (the note's path in the repository) and `noteComment` (the line posted, or an empty string without a root ticket).
