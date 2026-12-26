`waiting` is not empty, so `rootTicket` must show that it waits on the human. Read the ticket's labels.

- A Wayfinder ticket (its labels or title say so; see `docs/agents/issue-tracker.md`) takes no triage label: comment `Waiting on human: …` on it instead, naming the items of `waiting`. Return `wayfinder` true and `mark` `comment`.
- Any other ticket: add the label `ready-for-human` (`gh issue edit <n> -R <owner/repo> --add-label ready-for-human`). Return `wayfinder` false and `mark` `ready-for-human`.

Return `event`: `labelled` too.
