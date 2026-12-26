Something waits on the human, so mark the root ticket `rootTicket`.

- When `rootTicketKind` is `ordinary`, label it `ready-for-human`.
- When it is `wayfinder`, add no label: comment `Waiting on human: …` on it instead, naming the items of `waitingList`.

Return `ticketMark`: `kind` (`label` or `comment`), `value` (the label, or the comment's text) and `url` (the ticket's or the comment's address).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
