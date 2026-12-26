Check that the claim of the issue or PR in the `request` variable holds up, in the codebase at
`repository`. Change nothing on the tracker.

- A bug: reproduce it from the reporter's steps.
- A PR: check it out and run the relevant tests or commands to confirm the diff does what it claims.
  Read the diff before running anything from it. Do not run code that would harm the machine or
  expose credentials; report that instead.

Return `event`: `verified`, and `verification`:

- `result`: `confirmed`, `failed`, or `insufficientDetail` (the request does not say enough to
  check it).
- `report`: what you did and what happened; when confirmed, the code path.
