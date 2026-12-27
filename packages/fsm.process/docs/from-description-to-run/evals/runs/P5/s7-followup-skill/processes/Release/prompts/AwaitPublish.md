Wait with a background bash until-loop with a long timeout, never in the foreground. When the job fails, read its log. A CI flake: re-run only the failed jobs, and file the flake in the repository's tracker after a duplicate check; never push an empty commit. When that flake is already filed, raise this failure on its issue. Then wait for the re-run. Any other failure, or the same flake failing again after its re-run, goes in problem: the job, its error, the address of its run, the packages it could not publish and the dependents it held back. A 404 for a package npm view knows is a missing trusted publisher. Return in filedNow one line per issue you filed in this step, "- <owner/repo#n>: <title>", or an empty text.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `releaseMechanics` (a start parameter, through `read_data`): How the repository releases: the version pull request, the publish job, a first publish.
- the variable `mergeSha` (through `read_data`): The merge commit; blank while the pull request is not merged.
- the variable `packages` (through `read_data`): Each package the version pull request releases, its new version, and whether it is brand-new to npm.
- the variable `filedIssues` (through `read_data`): The issues filed during the release, one per line; blank when none.

## What to produce

- Return the variable `problem` through `submit_outputs`: What stopped the release: the failed job or refused merge, and its error. Plain text.
- Return the variable `filedNow` through `submit_outputs`: The issues this step filed, one per line; an empty text when none. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `published`: The session saw the publish job green.
  - `untrusted`: The session saw a 404 for a package that already exists. It needs `problem`. The run checks: `outputs.problem.contains("404")`.
  - `publishFailed`: The session saw the publish job fail for another reason. It needs `problem`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).

The npm registry, reached with npm. is reached with the `npm` command (Bash).
