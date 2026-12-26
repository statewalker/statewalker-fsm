For a bug, reproduce it from the reporter's steps. For a PR, check it out, run the relevant tests or commands and confirm the diff does what it claims. For another enhancement, confirm the behavior asked for is absent as described. Leave the repository as you found it. Write `## What was run`, `## Result` (confirmed with the code path, failed, or insufficient detail) and `## What it means` (whether the result changes the recommendation: insufficient detail is a strong needs-info signal; say whether the request needs grilling).

## What to read

- `repo` (a start parameter, through `read_data`): The project's repository folder, holding the tracker config and the label mapping under docs/agents/.
- the variable `item` (through `read_data`): The issue or PR, as #<number>.
- the file `item.md` (`Read` it): The full issue or PR, and what prior triage notes settled, asked and got answered.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a PR.
- the variable `category` (through `read_data`): The item's category role.
- the file `findings.md` (`Read` it): What the codebase says about the request: summary, redundancy search and where it looked, resembling prior rejections.
- the variable `maintainerNote` (through `read_data`): What the maintainer added to the direction.

## What to produce

- Write the file `verification.md`: What was run, what happened, and what it means for the outcome. It has the headings `## What was run`, `## Result`, `## What it means`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `confirmed`: The triager confirmed the claim. It needs `verification.md`.
  - `claimFailed`: The triager found that the claim does not hold. It needs `verification.md`.
  - `insufficientDetail`: The triager found too little detail to verify the claim. It needs `verification.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker: issues, pull requests, labels and comments. is reached with the `gh` command (Bash).
