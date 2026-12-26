The version pull request `version.pullRequest` depends on releases that are blocked: the repository ids in `lower-releases.json`.

Leave it open: do not merge it. Comment on it `Waiting on human: …`, naming each blocked release, and the steps: get that release out, then merge this pull request.

Return `releaseWaiting`: `why` (naming each blocked repository id), `url` (the comment's address) and `steps` (each step as one text, in order).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
