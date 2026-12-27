Comment the text of gate-record.md, unchanged, on the pull request, unless it is there already. Then merge the pull request with mergeHead as the expected head SHA (expectedHeadSha), and read the merge commit. When the head has moved or GitHub refuses the merge, do not force it: return in problem what GitHub answered and the head it has now.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- the variable `pullRequest` (through `read_data`): The version pull request's number.
- the variable `mergeHead` (through `read_data`): The head the gate cleared: the only one to merge at.
- the file `gate-record.md` (`Read` it): The gate record to post on the version pull request.

## What to produce

- Return the variable `recordUrl` through `submit_outputs`: The address of the posted gate record. Plain text.
- Return the variable `mergeSha` through `submit_outputs`: The merge commit; blank while the pull request is not merged. Plain text.
- Return the variable `problem` through `submit_outputs`: What stopped the release: the failed job or refused merge, and its error. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `merged`: The session merged the version pull request at the gated head. It needs `recordUrl`, `mergeSha`.
  - `mergeRefused`: The session saw the merge refused. It needs `problem`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
