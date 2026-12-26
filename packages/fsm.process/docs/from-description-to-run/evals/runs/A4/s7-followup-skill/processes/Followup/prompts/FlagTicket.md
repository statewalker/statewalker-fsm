Something waits on the human, so the root ticket `rootTicket` must show it.

- When `ticketKind` is `ticket`: add the label `ready-for-human` (`gh issue edit <n> -R <owner/repo> --add-label ready-for-human`) and return `flag` as `ready-for-human`.
- When `ticketKind` is `wayfinder`: a Wayfinder ticket takes no triage label. Comment `Waiting on human: …` on it instead, naming what `waiting` lists, and return `flag` as that comment, word for word.
