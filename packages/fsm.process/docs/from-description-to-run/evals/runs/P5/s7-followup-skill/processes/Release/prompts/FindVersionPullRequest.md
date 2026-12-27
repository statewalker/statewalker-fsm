releaseMechanics says how the repository makes its version pull request ("version packages"). Let any workflow run on main that opens or updates it end first, then look for it among the open pull requests. Read in it each package it releases and the version. For each package ask npm view whether the registry knows it: set firstPublish to true for a brand-new package, one npm has never served. A network error is not an answer: ask again. Merge nothing.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `checkout` (a start parameter, through `read_data`): The path of the repository's checkout.
- `releaseMechanics` (a start parameter, through `read_data`): How the repository releases: the version pull request, the publish job, a first publish.

## What to produce

- Return the variable `pullRequest` through `submit_outputs`: The version pull request's number. A whole number.
- Return the variable `headBranch` through `submit_outputs`: The version pull request's branch. Plain text.
- Return the variable `packages` through `submit_outputs`: Each package the version pull request releases, its new version, and whether it is brand-new to npm. A JSON list of objects with `name`, `version`, `firstPublish`.
- Return the variable `event` through `submit_outputs`, one of:
  - `found`: The session's version pull request passed the check. It needs `pullRequest`, `headBranch`, `packages`. The run checks: `outputs.pullRequest > 0 && size(outputs.packages) > 0 && outputs.packages.all(p, trim(p.name) != "" && trim(p.version) != "")`.
  - `noneOpen`: The session found no version pull request open.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).

The npm registry, reached with npm. is reached with the `npm` command (Bash).
