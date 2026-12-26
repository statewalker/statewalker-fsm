Write the hand-off note `subject` asks for, as `docs/process/handoffs.md` (under the folder `docs`) says.

1. Write `handoff-note.md` with these headings: `## Issues` (the table of issue, pull request and release), `## Gate findings fixed before merging`, `## Issues filed along the way`, `## Waiting on human` (numbered). Take the facts from `progress.md`. Add what the issues cannot hold. Keep it to what the next session needs to continue, and link what the pull requests and issues already say instead of repeating it. When the file is already there, read it before you rewrite it.
2. Put the same text in the subject's `handoffs/` folder of the project at `docs`, commit it on `branch` and push it, so that it is in the session's root pull request (open that pull request when there is none).
3. When `ticket` is not empty, comment one line on that root ticket linking the note. When it is empty there is no ticket: comment nowhere. Name the repository in every `gh` command (`-R <repo>`).

Return `note`: its `path`, the 40-character `commit`, the root pull request `pr` as `#n` and the comment's `commentUrl` (empty without a ticket). Return `event` `noted`.
