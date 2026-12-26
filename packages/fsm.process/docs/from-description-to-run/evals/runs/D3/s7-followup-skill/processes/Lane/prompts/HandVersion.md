Find the repository's open version pull request ("version packages") and wait until CI on its head is green. Wait on check runs with a background until-loop and a long timeout. For a CI flake re-run only the failed jobs and file the flake in the project's tracker; never retry inside a test or push an empty commit. If the same flake fails on main and skips a deploy, raise it on its issue. Return its number, head SHA, the packages it releases as name@version, and in newPackages those `npm view` shows npm has never served, separated by commas, or `none`.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `notes` (a start parameter, through `read_data`): Per-issue notes: the risk to watch, or first publish needed.
- the variable `checkout` (through `read_data`): The path of the repository's checkout.
- the file `repository.md` (`Read` it): The repository's deferred bugs and release mechanics.

## What to produce

- Return the variable `versionPull` through `submit_outputs`: The version pull request's number. A whole number.
- Return the variable `versionSha` through `submit_outputs`: The version pull request's head SHA. Plain text.
- Return the variable `packages` through `submit_outputs`: The packages and versions it releases, one per line. Plain text.
- Return the variable `newPackages` through `submit_outputs`: The packages npm has never served, separated by commas, or `none`. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `versionHandedBack`: The lane handed back the version pull request. It needs `versionPull`, `versionSha`, `packages`, `newPackages`.
  - `nothingToRelease`: The lane found no version pull request.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).

The npm registry serving the released packages. is reached with the `npm` command (Bash).
