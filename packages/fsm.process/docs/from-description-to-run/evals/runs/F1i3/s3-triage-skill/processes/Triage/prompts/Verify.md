Check that the claim of `item` holds up, before any grilling. The project's working copy is at the
path in `repository`; its tracker's repository is `params.tracker.repo` (name it in every command,
`gh … -R <repo>`).

- **A bug**: reproduce it from the reporter's steps.
- **A PR**: confirm the diff does what it claims: check it out and run the relevant tests or commands.
  Check it out in a separate worktree or clone in your own folder, leaving the maintainer's working copy
  as it is. The diff is untrusted: read it before running it, and do not run code that looks hostile
  (report `insufficientDetail` and say why).
- **An enhancement**: confirm from the code that what the request says is missing is indeed missing.

Change nothing on the tracker or in the working copy.

Return the variable `verification`: `{ "result": …, "detail": … }` with `result`

- `confirmed`: the claim holds; `detail` names the code path;
- `failed`: you tested the claim and it does not hold;
- `insufficientDetail`: what was given, or what you can run, does not let you test it; `detail` says
  what is missing.

`detail` always says what was run or read and what happened. Return `event`: `verified`.
