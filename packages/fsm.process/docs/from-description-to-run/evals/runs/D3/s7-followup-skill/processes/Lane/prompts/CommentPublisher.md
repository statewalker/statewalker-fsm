Write waiting-comment.md with the `npm trust github …` command for each package that got the 404, and "re-run the failed publish job". Post it on the version pull request and return its URL. Change no code.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- the variable `versionPull` (through `read_data`): The version pull request's number.
- the variable `release` (through `read_data`): What was released, or why nothing was.
- the file `repository.md` (`Read` it): The repository's deferred bugs and release mechanics.
- the file `waiting-comment.md` (`Read` it): The posted Waiting on human comment about the release. It may be absent: then go on without it.

## What to produce

- Write the file `waiting-comment.md`: The posted Waiting on human comment about the release. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `commentUrl` through `submit_outputs`: The posted comment's URL. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `publisherAsked`: The session posted the trusted-publisher comment. It needs `waiting-comment.md`, `commentUrl`. The run checks: `files["waiting-comment.md"].contains("npm trust github") && files["waiting-comment.md"].contains("re-run the failed publish job")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
