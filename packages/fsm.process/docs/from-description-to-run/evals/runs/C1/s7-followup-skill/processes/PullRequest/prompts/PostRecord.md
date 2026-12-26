The version pull request `pullRequest` of `repository` passed the gate at `head`. Post its gate record, like any other pull request's: the texts of `records`, in order and unchanged, as a comment on it; each ends with its `<!-- gate: ... -->` line.

Do not merge, push or close anything: the release's own checks come first, and the session merges after them.

Return `recordUrl`: the address of the comment (of the last one, when you posted several).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
