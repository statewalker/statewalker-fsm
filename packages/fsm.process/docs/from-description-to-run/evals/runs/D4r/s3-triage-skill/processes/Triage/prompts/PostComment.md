Post comment.md, unchanged, as a comment on the item, once. Return the URL the tracker prints.

## What to read

- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.
- the variable `itemNumber` (through `read_data`): The issue's or pull request's number.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a pull request.
- the file `comment.md` (`Read` it): The comment to post on the item, disclaimer first.

## What to produce

- Return the variable `commentUrl` through `submit_outputs`: The posted comment's URL. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `posted`: The triager posted the comment. It needs `commentUrl`. The run checks: `outputs.commentUrl.startsWith("http")`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, reached with the gh CLI from the repository. is reached with the `gh` command (Bash).
