Check that the item's claim holds up, before any grilling.

Read `context.md`, and with `read_data`: `item`, `recommendation`, `codebase`, `issueTracker`,
`trackerConfig`.

- A bug: reproduce it from the reporter's steps.
- A PR: fetch it into a separate scratch worktree (`git worktree add`, under your working folder),
  so the maintainer's working tree stays as it is; run the relevant tests or commands to confirm
  the diff does what it claims. Remove the worktree afterwards.
- An enhancement with no attached code: check what it says about today's behavior against the
  codebase. When it makes no checkable claim, say so.

Change no tracked file and nothing on the tracker.

Return `verification`:

- `result`: `confirmed`, `failed`, `insufficientDetail` (a strong `needs-info` signal) or
  `noCheckableClaim`.
- `report`: what you did and what happened.
- `codePath`: the code path, required when the result is `confirmed`; otherwise an empty string.
- `needsGrilling`: true when the request still needs fleshing out before it can be acted on.

Return `recommendation` updated in view of the report (same shape as before; for `wontfix` the
reason is `alreadyImplemented` or `rejected`, otherwise `none`), and `event`: `verified`.

On a send-back, change only what `## How the previous visit ended` names.

Done when verification holds the result with a report of what happened (the code path when
confirmed) and whether the request needs fleshing out.
