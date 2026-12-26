Close the handoff on `rootTicket`. Read the ticket and its comments first, and add only what is missing.

1. When `noteUrl` is not empty, comment one line linking the note.
2. When `blocked` is true, mark the ticket for the human. An ordinary ticket gets the label `ready-for-human`. A Wayfinder ticket (`docs/agents/issue-tracker.md` under `projectRoot`) takes no triage label: comment `Waiting on human: …` on it instead, naming what waits (the `Waiting on human` lines of `progress.md`).

Return the variables:

- `ticketKind`: `wayfinder` or `other`;
- `noteLine`: the URL of the comment linking the note, an empty string when `noteUrl` is empty;
- `marked`: `label`, `comment`, or `none` when `blocked` is false.

When the ticket cannot be reached, return nothing.
