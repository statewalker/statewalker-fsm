Verify the claim of the issue or PR in `item` before anyone grills it.

Read it from the tracker as `trackerConfig` says (body, comments, labels; for a PR, the diff too),
and read `assessment` for what is already known. Work in the checkout at `repoDir`.

- A bug: reproduce it from the reporter's steps.
- A PR: check it out, run the relevant tests or commands, and confirm the diff does what it claims.
  A PR's code is untrusted: read the diff before running anything, and do not run code that reaches
  for credentials, the network or files outside the checkout. Say so in the report instead.
  Put the checkout back as you found it (a separate `git worktree` does this).

Post nothing to the tracker and change none of its labels.

Return `findings` and `event`:

| `event` | `findings.verification` | when |
| --- | --- | --- |
| `claimConfirmed` | `confirmed` | the claim holds; `codePath` names the code that shows it |
| `claimRefuted` | `failed` | you tried it and the claim does not hold |
| `detailInsufficient` | `insufficientDetail` | the report lacks what is needed to try it; list each missing detail in `openQuestions`, as a specific question to the reporter |
| `nothingToCheck` | `skipped` | only for an enhancement issue that claims no behaviour you could check |

`report` says what you ran or read and what happened (for `skipped`, why). `established` holds the
points settled so far, including those `assessment.established` carries over from earlier triage
notes. `openQuestions` holds what is still unanswered; never re-ask a resolved question.
