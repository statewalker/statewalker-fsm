Leave the version pull request open. Comment on it `Waiting on human: first publish of <package>` for each of newPackages, with the repository's own steps from release: publish the first version and add its npm trusted publisher. Return the comment's text and URL.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `release` (a start parameter, through `read_data`): The repository's release mechanics.
- the variable `versionPr` (through `read_data`): The version pull request's number.
- the variable `newPackages` (through `read_data`): The brand-new packages it would release, comma-separated, or `none`.

## What to produce

- Return the variable `releaseWait` through `submit_outputs`: The `Waiting on human` comment posted about the release, with its URL and steps. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `firstPublishAsked`: The session posted the first-publish comment. It needs `releaseWait`. The run checks: `outputs.releaseWait.contains("Waiting on human: first publish of")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
