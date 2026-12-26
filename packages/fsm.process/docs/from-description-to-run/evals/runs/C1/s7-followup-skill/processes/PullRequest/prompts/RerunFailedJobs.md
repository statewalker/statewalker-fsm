You are the lane of `repository`. CI on `pullRequest` failed because of a flake; `ci` names the failed jobs.

1. Re-run only the failed jobs (`gh run rerun <run> --failed -R <repository>`). Never retry inside a test or push an empty commit.
2. File the flake in the project's tracker, after a duplicate check; when it has an issue already, use that one.
3. If the same flake fails on `main` and skips a deploy, raise it in a comment on its issue.

Return:
- `rerun`: `jobs` (the names of the jobs re-run), `flakeIssue` (`owner/repo#n`), `deploySkippedOnMain` (true or false), `raisedOn` (the comment's address, or empty);
- `filedIssues`: the flake's issue when you created it, as `owner/repo#n: title`, else an empty list.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
