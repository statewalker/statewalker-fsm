For a bug, reproduce it from the reporter's steps. For a PR, check it out and run the relevant tests or commands to confirm the diff does what it claims. For another request, check its claim against the codebase. Report confirmed with the code path, failed, or insufficient detail (a strong needs-info signal). Follow the maintainer's direction.

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, with its issue-tracker config.
- the file `item.md` (`Read` it): The full issue or pull request: body, comments, labels, author, dates, the diff for a PR, and prior triage notes.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a pull request.
- the variable `category` (through `read_data`): The item's category role: the one it carries, else the one that fits, until the maintainer directs one.
- the file `findings.md` (`Read` it): What the codebase shows about the request, where the redundancy search looked, and any similar prior rejection.
- the variable `direction` (through `read_data`): What else the maintainer said when directing. It may be absent: then go on without it.

## What to produce

- Write the file `verification.md`: What the verification did and what happened, with the code path when confirmed. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `claimVerdict` through `submit_outputs`: How the claim held up. Exactly one of `confirmed`, `failed`, `insufficient-detail`.
- Return the variable `grillingSuggested` through `submit_outputs`: Whether the request needs fleshing out, as the triager sees it. true or false.
- Return the variable `event` through `submit_outputs`, one of:
  - `verified`: The triager's verification report passed the check. It needs `verification.md`, `claimVerdict`, `grillingSuggested`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, holding issues, pull requests, labels and comments. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
