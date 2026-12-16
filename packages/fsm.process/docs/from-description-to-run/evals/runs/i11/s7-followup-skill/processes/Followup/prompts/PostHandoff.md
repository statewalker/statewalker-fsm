Post the checkpoint on the root ticket `rootTicket` with the tracker command line in `bin` (`tracker comment`, `tracker label`):

1. Comment `progress.md` on the root ticket, as it is.
2. When `noteNeeded` is true: commit `handoff.md` as `handoffs/<root ticket>.md` in the session's root pull request, and comment one line on the root ticket linking it.
3. When `waiting` is not empty: label the root ticket `ready-for-human`. A Wayfinder ticket (`rootWayfinder` true) takes no triage label: comment `Waiting on human: …` on it instead, listing the waiting items.

Write `posted.md`: every comment, commit and label, one per line, with the comment texts. Return `labelled`: `ready-for-human`, `wayfinder-comment` or `none`.
