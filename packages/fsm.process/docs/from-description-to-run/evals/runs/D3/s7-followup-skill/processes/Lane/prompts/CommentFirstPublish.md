Leave the version pull request open. Write waiting-comment.md: `Waiting on human: first publish of <package>` for each new package, with the repository's own steps to publish the first version and add its npm trusted publisher. Post it on the version pull request and return its URL.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- the variable `versionPull` (through `read_data`): The version pull request's number.
- the variable `newPackages` (through `read_data`): The packages npm has never served, separated by commas, or `none`.
- the file `repository.md` (`Read` it): The repository's deferred bugs and release mechanics.
- the file `waiting-comment.md` (`Read` it): The posted Waiting on human comment about the release. It may be absent: then go on without it.

## What to produce

- Write the file `waiting-comment.md`: The posted Waiting on human comment about the release. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `commentUrl` through `submit_outputs`: The posted comment's URL. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `firstPublishAsked`: The session posted the first-publish comment. It needs `waiting-comment.md`, `commentUrl`. The run checks: `files["waiting-comment.md"].contains("Waiting on human: first publish of ")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
