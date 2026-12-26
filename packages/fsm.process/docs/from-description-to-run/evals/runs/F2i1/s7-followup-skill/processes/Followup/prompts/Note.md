Read `results.md`, and `leftOver`, `rootTicket` and `processDocs` with `read_data`; the rules of a note are in `docs/process/handoffs.md` under `processDocs`.

Write `handoff-note.md` (read it first when it is there from an earlier visit). Keep it to what the next session needs to continue: link what the pull requests and issues already say. It opens with what `leftOver` names, then has these headings:

```
## Issues
## Gate findings fixed before merging
## Issues filed
## Waiting on human
```

`Issues` is the table of issue, pull request and release; `Waiting on human` is a numbered list. An empty section says "None."

Commit the note into its subject's `handoffs/` folder, in the session's root pull request (open that pull request when there is none yet; when an earlier visit committed the note, update that file). Return `noteUrl`, the full URL of the committed note.
