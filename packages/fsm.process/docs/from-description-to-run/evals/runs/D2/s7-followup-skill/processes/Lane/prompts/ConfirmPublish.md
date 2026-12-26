Wait for the publish job on versionCommit with a background until-loop. Then confirm each new version with `npm view`; a green job is not proof. If the job got a 404 for a package that already exists, name in missingPackages that package and the dependents the job held back.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `release` (a start parameter, through `read_data`): The repository's release mechanics.
- the variable `versionCommit` (through `read_data`): The version pull request's merge commit.

## What to produce

- Return the variable `published` through `submit_outputs`: The versions npm view shows. Plain text.
- Return the variable `missingPackages` through `submit_outputs`: The existing packages whose publish got a 404, and the dependents held back. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `versionsServed`: The session saw npm serve the new versions. It needs `published`.
  - `publisherMissing`: The session saw the publish of an existing package get a 404. It needs `missingPackages`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.

The npm registry the packages are published to. is reached with the `npm` command (Bash).
