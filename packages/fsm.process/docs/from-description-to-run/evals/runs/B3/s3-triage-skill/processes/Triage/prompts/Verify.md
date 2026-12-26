Check that the claim of number `item` on `repo` holds up, before anyone spends time on it.
`findings.md` says what is claimed and where the code is.

Work on a copy: clone or copy the project at `project` into `scratch/` of your working folder, and
run everything there. Change nothing in the project itself or on the tracker.

- For an issue: reproduce the bug by the reporter's steps.
- For a PR: check out its branch or apply its diff (`gh pr diff <item> -R <repo>`), then run the tests
  or commands that show whether the diff does what it claims.

Write `verification.md` with the heading `## Verification`: what you ran, what happened, and what that
says about the claim.

The maintainer reads this report before anything goes on, whatever the verdict.

Return `commands`, what you ran, in order; `codePath`, the file and symbol where the claim shows in
the code, or an empty string; and `event`:

- `confirmed`: the bug shows, or the diff does what it claims. `codePath` is needed.
- `notConfirmed`: you could try it, and the claim did not hold.
- `insufficientDetail`: the report says too little to try it. Say in verification.md which details
  are missing.
