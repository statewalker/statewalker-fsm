Mark the root ticket `rootTicket`.

1. When `noteLink` is not empty, post a one-line comment linking the note. Return that comment's link
   as `noteComment`. Otherwise post nothing and return `noteComment` empty.
2. When `progress.waitingOnHuman` has entries, label the ticket `ready-for-human` and return
   `waitingMark`: `label`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it
   instead and return `comment`.
3. When the list is empty, add no label and no such comment, and return `waitingMark`: `none`.

Return `event`: `ticketMarked`.
