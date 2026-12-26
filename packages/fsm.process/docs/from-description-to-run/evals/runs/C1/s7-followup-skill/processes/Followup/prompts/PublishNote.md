Publish the note `handoff-note.md`.

1. Commit it, unchanged, at `notePath` on the branch of the session's root pull request `rootPullRequest`, and push.
2. When `rootTicket` is not empty, comment one line on it linking the note.

Return `notePublished`: `commit` (the bare SHA), `url` (the note's address) and `linkComment` (the comment's address, or empty without a root ticket).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
