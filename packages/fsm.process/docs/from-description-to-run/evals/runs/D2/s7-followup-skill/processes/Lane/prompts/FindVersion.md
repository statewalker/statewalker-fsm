Find the repository's open version pull request ("version packages") as release describes, and wait for CI on its head in a background until-loop. Return its number, its head SHA, and the packages it would release that npm does not have yet (comma-separated, or `none`). Do not merge it.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `release` (a start parameter, through `read_data`): The repository's release mechanics.

## What to produce

- Return the variable `versionPr` through `submit_outputs`: The version pull request's number. A whole number.
- Return the variable `versionSha` through `submit_outputs`: The version pull request's head SHA. Plain text.
- Return the variable `newPackages` through `submit_outputs`: The brand-new packages it would release, comma-separated, or `none`. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `versionHandedBack`: The lane handed back the version pull request. It needs `versionPr`, `versionSha`, `newPackages`.
  - `nothingToRelease`: The lane found no version pull request open.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.

The npm registry the packages are published to. is reached with the `npm` command (Bash).
