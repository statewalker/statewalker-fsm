Something in `waiting` waits on the human: flag the root ticket `ticket`.

- `ticketKind` `other`: add the label `ready-for-human` to it. `how` is `label`, `url` the ticket's URL.
- `ticketKind` `wayfinder`: it takes no triage label. Comment `Waiting on human: …` on it with the entries of `waiting` instead. `how` is `comment`, `url` the comment's URL.

Do only the one that applies, once. Name the repository in every `gh` command (`-R <repo>`). Return `flag` and `event` `flagged`.
