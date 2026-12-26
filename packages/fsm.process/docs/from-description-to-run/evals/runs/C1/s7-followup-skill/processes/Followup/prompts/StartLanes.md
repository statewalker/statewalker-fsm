Write the lane brief and the notes of each issue; the lanes start from them.

1. Read the template `laneBriefTemplate` (under `projectRoot`) and write this run's brief to `lane-brief.md`: the template, filled in for the run. The repository, checkout, issues and notes reach each lane on their own; do not list them in the brief.
2. For each issue of `repositories`, give the risk to watch, and a note: what the lane must know, such as "first publish needed" when the issue adds a package npm does not have yet (see `prepared`), or a deferred bug it touches. The note may be empty.
3. Split a lane of more than `batchSize` issues into sequential batches of at most `batchSize`, keeping the lane's order. The last batch owns the release.

Return `issueNotes`: `ref`, `batch` (from 1), `risk` and `note`, one entry per issue.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
