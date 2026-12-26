Hand the work off. `results.json` holds every lane's result (`results` per issue with the findings `fixed` before merging, `versionFixed` for the version pull request, `release`, `versions`, `filed`), `waiting` what the human must do, `asideList` the issues set aside. State only what they say.

The table has one row per issue: issue → pull request → release. An issue set aside has its reason in place of a pull request; a repository with nothing to release says `nothing to release`.

Do these in order. When you are sent back, look at what you already posted and change that, never post twice.

1. **Checkpoint.** With a `rootTicket`: comment on it `Progress:` with the table, then one `Waiting on human: …` line per item of `waiting` (`docs/agents/issue-tracker.md`, "Checkpoints", under `docs`). Return the comment's URL as `checkpointUrl`.
2. **Note.** Only when the issues cannot hold what is left (`docs/process/handoffs.md`, "When to write a note"): write a note in its subject's `handoffs/` folder and commit it in the session's root pull request. It holds the table, the gate findings fixed before merging (`fixed`, `versionFixed`), every issue filed along the way (`filed`) and the numbered **Waiting on human** list; keep it to what the next session needs, and link what pull requests and issues already say. Return its path as `notePath`, or `""` when none was needed.
3. **Link.** With a note and a `rootTicket`: comment one line on the ticket linking the note.
4. **Label.** With a `rootTicket` and a `waiting` list that is not empty: put the label `ready-for-human` on it and return `label` `ready-for-human`. When `wayfinder` is true put no label: comment `Waiting on human: …` on the ticket and return `label` `""`.
5. **Report.** Write `report.md` for the human, in this order: when something waits, `## Waiting on human`, numbered, one item per entry of `waiting` with its ref, pull request and steps, word for word; `## Issues`, the table; `## Fixed before merging`, the version pull requests' findings too; `## Issues filed`. Link the note when there is one.

Without a `rootTicket` create none: skip 1, 3 and 4, and return `checkpointUrl` and `label` as `""`. Each waiting issue already carries its own comment.
