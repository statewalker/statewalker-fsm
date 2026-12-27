Comment the text of record.md, unchanged, on the pull request and return the address of the comment.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- the file `record.md` (`Read` it): The gate record to post.
- the variable `pullRequest` (through `read_data`): The number of the issue's pull request; 0 before it is opened.

## What to produce

- Return the variable `recordUrl` through `submit_outputs`: The address of the posted record. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `recordPosted`: The lane posted the record. It needs `recordUrl`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
