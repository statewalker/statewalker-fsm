Find the repository's version pull request ("version packages") by its release mechanics and wait until CI on its head is green. Return its URL, head SHA and check runs' output, and in newPackages the packages it would publish that npm does not know (an empty list when none). When nothing merged calls for a release there is no such pull request: say so.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- `checkout` (a start parameter, through `read_data`): The repository's checkout, in the workspace.
- `release` (a start parameter, through `read_data`): The repository's release mechanics.
- `laneBrief` (a start parameter, through `read_data`): The lane brief's text.
- `workspace` (a start parameter, through `read_data`): The folder with the process documents and the checkouts.

## What to produce

- Return the variable `pullRequest` through `submit_outputs`: The pull request in hand (URL), empty when none is open. Plain text.
- Return the variable `headSha` through `submit_outputs`: The pull request's head commit with green CI. Plain text.
- Return the variable `ciChecks` through `submit_outputs`: The check runs' output on headSha. Plain text.
- Return the variable `newPackages` through `submit_outputs`: The packages the version pull request would publish for the first time. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `versionHandedBack`: The lane handed back the version pull request with green CI. It needs `pullRequest`, `headSha`, `ciChecks`. The run checks: `has(outputs.newPackages)`.
  - `noVersion`: The lane found no version pull request to release.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.

The npm registry. is reached with the `npm` command (Bash).
