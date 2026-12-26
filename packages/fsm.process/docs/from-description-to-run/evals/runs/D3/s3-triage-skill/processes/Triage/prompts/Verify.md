For a bug, reproduce it from the reporter's steps. For a PR, check it out and run the relevant tests or commands to confirm the diff does what it claims. For another request, check its claims about the current behaviour against the code. Write in verification.md what you ran and what happened, with the code path when the claim is confirmed, or what is missing when the detail is insufficient. Leave the repository as you found it.

## What to read

- `repo` (a start parameter, through `read_data`): The path of the project repository.
- the file `item.md` (`Read` it): The full item: body, comments, labels, author, dates and, for a PR, the diff.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a PR.
- the variable `itemRef` (through `read_data`): The issue or PR to triage, as #<number>.
- the file `findings.md` (`Read` it): What the codebase and earlier triage say of the request.
- the variable `direction` (through `read_data`): The maintainer's direction in their words, possibly empty.

## What to produce

- Write the file `verification.md`: What was run to verify the claim and what happened, with the code path when confirmed. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `claimConfirmed`: The agent confirmed the claim. It needs `verification.md`.
  - `claimFailed`: The agent found that the claim does not hold. It needs `verification.md`.
  - `detailMissing`: The agent found too little detail to verify the claim. It needs `verification.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
