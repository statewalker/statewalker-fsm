Check that the claim in `item.md` holds up, following `direction` where it says something. Work in a scratch copy of the codebase at `repo` (a clone or worktree in `scratch/` of your folder), so that the maintainer's working copy stays as it is.

- **A bug**: reproduce it from the reporter's steps.
- **A PR**: check it out and run the relevant tests or commands; confirm that the diff does what it claims. The file at `trackerConfig` says how to reach the PR.
- **An enhancement**: confirm in the code that what it asks for is missing.

Write `verification.md`: what you tried (commands included), then `## What happened`. Report what you saw, never what you expect.

Return `event` `verified` and:

- `verdict`: `confirmed`, `notConfirmed` (you tried, and the claim did not hold) or `insufficientDetail` (the item does not say enough to try);
- `codePath`: for `confirmed`, the path and symbol that show it, written as in `verification.md`; else an empty string;
- `proposal`: the outcome you now propose, all four fields as before; `needs-info` when detail is insufficient;
- `grillAdvice`: what the maintainer still has to settle before the outcome, or an empty string when the request is already fleshed out.

If the codebase cannot be read, write nothing and say so.
