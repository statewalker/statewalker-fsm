The publish job `publish.job` of `repository` failed on a flake. Re-run only the failed job, once. File the flake in the project's tracker, after a duplicate check; when it has an issue already, use that one.

Return `publishRerun`: `job` (the job's link) and `flakeIssue` (`owner/repo#n`); and `filedIssues`: the flake's issue when you created it, as `owner/repo#n: title`, else an empty list.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
