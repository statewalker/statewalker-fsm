For a bug, reproduce it from the reporter's steps. For a PR, check it out and run the relevant tests or commands to confirm the diff does what it claims. For an enhancement issue, check what it says of the current behavior. Report what you ran and what happened, then say whether you think the request needs grilling, and why.

## What to read

- `repo` (a start parameter, through `read_data`): The project repository's folder, where the tracker's commands run.
- the variable `itemNumber` (through `read_data`): The issue's or pull request's number.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a pull request.
- the file `item.md` (`Read` it): The full issue or PR: body, comments, labels, author, dates and, for a PR, the diff.
- the file `context.md` (`Read` it): What the codebase, the earlier rejections and the earlier triage notes say of the request.
- the variable `category` (through `read_data`): The item's category role.
- the variable `direction` (through `read_data`): What the maintainer adds to the direction.

## What to produce

- Write the file `verification.md`: What happened when the claim was checked, with the code path when confirmed. It has the headings `## What happened`, `## Is grilling needed`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `confirmed`: The triager confirmed the claim. It needs `verification.md`.
  - `notConfirmed`: The triager's check of the claim failed. It needs `verification.md`.
  - `insufficientDetail`: The triager found too little detail to check the claim. It needs `verification.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, reached with the gh CLI from the repository. is reached with the `gh` command (Bash).
