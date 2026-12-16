Check the claim before any grilling.

- A bug (`category` = bug): reproduce it from the reporter's steps in the codebase at `repo`.
- A PR (`itemInfo.kind` = pr): check out the diff and run the relevant tests or commands; confirm it does what it claims.
- An enhancement that is not a PR: nothing to reproduce; check its premises against the code, `notApplicable` if there is none.

Write `verification.md`: what you ran and what happened, with the code path when confirmed. Set `verdict` to `confirmed`, `failed`, `insufficient` (the report lacks the detail to reproduce) or `notApplicable`.
