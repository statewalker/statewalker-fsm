Read `rootTicket` with `read_data`. Add the label `ready-for-human` to that ticket with the `gh` CLI or
the session's GitHub tools. Change nothing else on it.

Then read the ticket's labels back from the tracker.

Return `rootLabels` (every label the tracker now shows on the ticket) and `event`: `labelled`.

When the previous visit was sent back, fix only what the reason names.

Done when the root ticket has the label `ready-for-human`.
