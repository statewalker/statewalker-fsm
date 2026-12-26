Finish the root ticket (`rootTicket`). Do only what is not done yet: read the ticket's comments and labels first.

1. When `checkpoint.left` is not empty, `handoff.md` is the handoff note. Copy it unchanged into its subject's `handoffs/`
   folder in the `workspace` repository (`docs/process/handoffs.md` says which folder and file name), commit it on the session
   branch (`branch`), the head of the session's root pull request, and push that branch. Commit no other file. Then comment
   one line on the root ticket linking the note.
2. When `waiting` is not empty: on an ordinary ticket, add the label `ready-for-human`
   (`gh issue edit <n> -R <owner/repo> --add-label ready-for-human`); on a Wayfinder ticket (`wayfinder` true), which takes no
   triage label, comment one line `Waiting on human: …` naming what waits. When `waiting` is empty, do neither.

Name the repository with `-R` in every `gh` command. Return `closing`: `notePath` (the note's path in the repository), `commit` and
`linkUrl`, each empty when there is no note, and `mark`: `label`, `comment` or `none`.
