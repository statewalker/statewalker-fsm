Every issue of this run was set aside; `asideList` holds each with its reason. No lane ran, nothing was merged or released, and nothing waits on the human. State only that.

1. **Checkpoint.** With a `rootTicket`: comment on it `Progress:` with a table issue → pull request → release, one row per issue of `asideList` with its reason in place of a pull request (`docs/agents/issue-tracker.md`, "Checkpoints", under `docs`). Return the comment's URL as `asideCheckpointUrl`. When you are sent back, correct that comment, never post a second one. Without a `rootTicket` create none and return `""`.
2. **Report.** Write `report.md` for the human: one sentence that every issue was set aside, then `## Issues` with the same table, each reason word for word.

Put no label on the ticket, and write no handoff note: the comment holds everything.
