Wait for the check runs on the head `head` of the pull request `pullRequest` in `repository`.

Poll them in a background until-loop (`gh pr checks <n> -R <repository>`), for at most 60 minutes. Change nothing: no push, no re-run.

Return the variable `ci`:
- `state`: `green` when every check on that head passed; `red` when a job failed because of the change; `flaked` when every failed job failed for a reason unrelated to the change (it passes on other commits, or is a known flake); `expired` when checks still run after 60 minutes;
- `headSha`: the bare SHA whose check runs you read;
- `failingJobs`: the names of the failed jobs, or of those still running when expired; empty when green;
- `detail`: one or two sentences, with the job's link.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
