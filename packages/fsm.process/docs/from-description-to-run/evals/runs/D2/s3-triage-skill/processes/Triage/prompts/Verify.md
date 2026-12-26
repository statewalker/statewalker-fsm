For a bug, reproduce it in repo from the reporter's steps. For a PR, check it out and run the relevant tests or commands to confirm the diff does what it claims, then return to the branch you started on. For an enhancement issue, check what it says of the present behaviour. Write verification.md: what you ran and what happened, with the code path when confirmed, or the detail that is missing. Return in grillAdvice one or two sentences: whether you think the request needs fleshing out, and why.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the project's repository, holding the issue-tracker config, the glossary, the ADRs and .out-of-scope/.
- the variable `itemRef` (through `read_data`): The issue or PR, such as #42.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a PR.
- the variable `category` (through `read_data`): The item's category role.
- the file `item.md` (`Read` it): The full issue or PR, and what its prior triage notes resolved and still ask.
- the file `context.md` (`Read` it): The relevant code, the redundancy check and the prior-rejection check.
- the variable `direction` (through `read_data`): What else the maintainer directed.

## What to produce

- Write the file `verification.md`: What was run to check the claim, and what happened. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `grillAdvice` through `submit_outputs`: Whether the agent thinks the request needs fleshing out, and why. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `confirmed`: The claim held when checked. It needs `verification.md`, `grillAdvice`.
  - `claimFailed`: The claim did not hold when checked. It needs `verification.md`, `grillAdvice`.
  - `insufficientDetail`: The item gives too little detail to check the claim. It needs `verification.md`, `grillAdvice`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker, reached with the CLI its config names (gh). is reached with the `gh` command (Bash).
