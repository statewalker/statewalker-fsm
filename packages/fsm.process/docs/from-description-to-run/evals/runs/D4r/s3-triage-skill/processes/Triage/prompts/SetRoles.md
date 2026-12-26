With the labels labelMap gives, set the category role and the state role (wontfix for either wontfix outcome) on the item, and remove every other category and state role it carries. Return the labels it has afterwards.

## What to read

- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.
- the variable `itemNumber` (through `read_data`): The issue's or pull request's number.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a pull request.
- the variable `labelMap` (through `read_data`): The tracker's label for each canonical role, one `role: label` per line.
- the variable `category` (through `read_data`): The item's category role.
- the variable `outcome` (through `read_data`): The state role to apply; wontfix says why.
- the file `item.md` (`Read` it): The full issue or PR: body, comments, labels, author, dates and, for a PR, the diff.

## What to produce

- Return the variable `appliedRoles` through `submit_outputs`: The labels the item carries after the change. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `rolesSet`: The triager applied the roles. It needs `appliedRoles`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, reached with the gh CLI from the repository. is reached with the `gh` command (Bash).
