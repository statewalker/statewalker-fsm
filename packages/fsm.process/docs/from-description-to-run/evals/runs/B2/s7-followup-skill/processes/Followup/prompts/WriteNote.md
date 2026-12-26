Read "When to write a note" in `docs/process/handoffs.md` of the hub. A handoff note is written only when the
issues cannot hold what is left. Judge that from `progress.md`, `lanes.json` and `releases.json`.

When they can: return `event` `noteNotNeeded` and `noNoteWhy`, one sentence, and write no file.

When they cannot: read `handoff.md` first if it exists, then write it. Keep it to what the next session needs to continue, and
link what the pull requests and issues already say. It has these sections:

```markdown
## Issues
a table: issue, pull request, release
## Gate findings
the gate findings that were fixed before merging
## Issues filed
every issue filed along the way
## Waiting on human
a numbered list, one item per entry of `waiting`
```

Return `event` `noteWritten` and `notePath`: the note's path in the hub, a `.md` file in its subject's `handoffs/`
folder.
