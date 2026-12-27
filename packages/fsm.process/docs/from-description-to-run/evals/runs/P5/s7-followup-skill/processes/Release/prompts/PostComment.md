Comment the text of comment.md, unchanged, on the pull request and return the address of the comment.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- the variable `pullRequest` (through `read_data`): The version pull request's number.
- the file `comment.md` (`Read` it): The Waiting on human comment for the version pull request.

## What to produce

- Return the variable `commentUrl` through `submit_outputs`: The address of the posted comment. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `commented`: The session posted the comment. It needs `commentUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
