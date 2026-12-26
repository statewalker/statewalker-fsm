Comment on the version pull request, as `Waiting on human:`, the `npm trust github …` command for each of missingPackages that lacks a trusted publisher, and "re-run the failed publish job". Change no code. Return the comment's text and URL.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `release` (a start parameter, through `read_data`): The repository's release mechanics.
- the variable `missingPackages` (through `read_data`): The existing packages whose publish got a 404, and the dependents held back.
- the variable `versionPr` (through `read_data`): The version pull request's number.

## What to produce

- Return the variable `releaseWait` through `submit_outputs`: The `Waiting on human` comment posted about the release, with its URL and steps. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `trustAsked`: The session posted the npm trust commands. It needs `releaseWait`. The run checks: `outputs.releaseWait.contains("npm trust github") && outputs.releaseWait.contains("re-run the failed publish job")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
