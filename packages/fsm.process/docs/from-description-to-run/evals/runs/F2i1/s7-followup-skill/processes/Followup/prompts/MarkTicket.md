Read `results.md`, and `rootTicket`, `noteUrl` (absent when there is no note) and `processDocs` with `read_data`. Read the ticket with its comments and labels first; what an earlier visit already did is not done again. Name the repository in every command.

1. When `noteUrl` is there, comment one line on the ticket linking the note.
2. When the `Waiting on human` list of `results.md` is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead.

Return the variables:

- `linkUrl`: the full URL of the comment linking the note, or an empty string without a note;
- `marking`: `label` when you labelled the ticket, `comment` for a Wayfinder ticket, `none` when the list is empty.
