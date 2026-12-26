Read the variables `rootTicket`, `ticketKind`, `waitingList`, `laneResults`, `docs` and `branch` with `read_data`, the files `progress.md` and `report.md`, and `<docs>/docs/agents/issue-tracker.md` ("Checkpoints") and `<docs>/docs/process/handoffs.md` ("When to write a note").

Do this in order, with the `gh` CLI naming the repository in every command:

1. When `rootTicket` is not empty, post `progress.md` verbatim as a comment on it (the checkpoint).
2. Decide whether the issues can hold what is left (`handoffs.md`). Only when they cannot, write `handoff-note.md` (read it first if it exists): keep it to what the next session needs, link what the pull requests and issues already say, and give it exactly these parts: the issue → pull request → release table (from `progress.md`), a section "Gate findings fixed before merging", a section "Issues filed" (every issue filed along the way, from `laneResults`), and a section "Waiting on human" with the numbered list (`1. ...`, from `waitingList`). Commit it as `handoffs/followup/handoff-note.md` on the branch `branch` of the root ticket's repository and open or update that branch's pull request (the session's root pull request); then comment one line on the root ticket linking the note.
3. When `waitingList` is not empty and `rootTicket` is not empty: label the ticket `ready-for-human` (`gh issue edit <n> -R <repo> --add-label ready-for-human`), except a Wayfinder ticket (`ticketKind` `wayfinder`), which takes no triage label: comment `Waiting on human: ...` on it with the list instead.

Return the variable `handoff`: `{ "checkpoint": "<the Progress comment's URL or id, empty without a root ticket>", "note": "<the note's path in the repository, empty when no note>", "noteComment": "<the link comment's URL or id, empty when no note>", "label": "ready-for-human | none", "wayfinderComment": "<the comment's URL or id, or empty>" }`.

If the tracker refuses a comment, leave that field empty: record only what the tracker shows.
