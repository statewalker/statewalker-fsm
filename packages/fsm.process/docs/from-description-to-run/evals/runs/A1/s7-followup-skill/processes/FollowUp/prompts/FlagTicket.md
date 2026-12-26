Flag the root ticket `rootTicket` for the human: the list `waiting` is not empty.

Read the ticket (`gh issue view <n> -R <owner/repo>`). `docs/agents/issue-tracker.md` under the folder `project` says what makes a Wayfinder ticket.

- A normal ticket: add the label `ready-for-human` (`gh issue edit <n> -R <owner/repo> --add-label ready-for-human`).
- A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead, naming the items of `waiting`.

Return the variables:

- `event`: `flagged`.
- `flagged`: `{ wayfinder, kind, url }`: `wayfinder` true or false; `kind` `label` or `comment`; `url` the comment's link, or the ticket's when it got the label.
