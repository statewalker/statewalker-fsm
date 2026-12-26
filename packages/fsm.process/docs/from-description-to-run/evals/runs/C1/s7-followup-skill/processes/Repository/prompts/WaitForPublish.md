Wait for the publish job (`mechanics.publishJob`) on the merge commit `releaseMerge.mergeCommit` of `repository`: poll it in a background until-loop, for at most 60 minutes. Change nothing: no re-run.

Return `publish`:
- `mergeCommit`: the commit whose job you read;
- `state`: `green`; `notFound` when npm answered 404 for a package that already exists; `flaked` when it failed for a passing reason unrelated to the release (a lost runner, a network error); `failed` for any other failure; `expired` when it still runs after 60 minutes;
- `job`: the job's link;
- `detail`: what the job showed, in one or two sentences;
- `packages`: for `notFound`, the packages npm answered 404 for, then the dependents the job held back; else an empty list.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
