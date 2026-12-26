Wait for the `publish` job on the merge commit, using a background until-loop with a long timeout; for a flake re-run only the failed jobs. Then confirm every version with `npm view`: a green job is not proof. Re-check for a few minutes before deciding that a version is not served. A 404 for a package that already exists means npm has no trusted publisher for this repository; the job then holds back that package's dependents too. Say in release what npm serves, or what is not served, why, and what the human must do. When the cause is a defect in the repository's release setup, file it as a new issue after a duplicate check and name it in release; do not improvise a release fix.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- the variable `versionMergeSha` (through `read_data`): The merge commit of the version pull request.
- the variable `packages` (through `read_data`): The packages and versions it releases, one per line.
- the file `repository.md` (`Read` it): The repository's deferred bugs and release mechanics.

## What to produce

- Return the variable `release` through `submit_outputs`: What was released, or why nothing was. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `published`: The session saw npm serve every new version. It needs `release`.
  - `publisherMissing`: The session saw a 404 for a package that already exists. It needs `release`.
  - `notServed`: The session saw a version npm does not serve for another reason. It needs `release`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).

The npm registry serving the released packages. is reached with the `npm` command (Bash).
