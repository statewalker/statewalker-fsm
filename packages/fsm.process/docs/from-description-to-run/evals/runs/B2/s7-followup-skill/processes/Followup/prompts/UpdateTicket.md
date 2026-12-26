Finish the root ticket `rootTicket`:

1. When there is a `noteUrl`, comment one line on it linking the note. Return `linkUrl`: that comment's URL (`""` when
   there is no note).
2. When `waiting` is not empty, label the ticket `ready-for-human` and return `triage` `readyForHuman`. A Wayfinder ticket
   (`rootKind` `wayfinder`) takes no triage label: comment `Waiting on human: …` on it instead, naming what waits, and return
   `waitingComment`. When `waiting` is empty, do neither and return `none`.

Return `marked`: the label or the comment's URL as the tracker shows it, or `nothing waits`.
