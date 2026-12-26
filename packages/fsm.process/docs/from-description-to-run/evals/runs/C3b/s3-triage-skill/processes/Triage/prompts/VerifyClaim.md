Check that the claim of the item in `item.md` holds up. The maintainer directed `category`, `role` and `closeReason`, with `directionNote`.

- **Bug**: reproduce it from the reporter's steps, in a copy of `repository`.
- **PR**: confirm the diff does what it claims: check it out (commands in `trackerConfig`; name `tracker`) in a copy of `repository` and run the relevant tests or commands.
- **Enhancement issue**: a light check. Confirm that the behaviour is missing, from the redundancy result in `context.md` (do not search again), and that what the request says about current behaviour is true.

Copy the repository into `scratch/` in your folder; do not change the original.

Write `verification.md` with `## What was run` (commands or steps, or what was read) and `## What happened`. Return:

- `verification`: `confirmed`, `failed` (the claim does not hold) or `insufficientDetail` (it cannot be checked with what the item says);
- `codePath`: for `confirmed`, where in the code it shows (`src/list.js:14`); otherwise `""`;
- `proposedRole` and `proposedReason` (`implemented` or `rejected` for `wontfix`, else `none`): what the evidence points to now. Keep the directed ones when the evidence does not speak against them; `insufficientDetail` points to `needs-info`;
- `proposedWhy`: why, in one or two sentences;
- `event`: `grillingNeeded` when the request needs fleshing out and the maintainer can help, `verified` otherwise.

When the repository cannot be read, write nothing and stop.
