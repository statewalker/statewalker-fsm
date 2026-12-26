# Questions to the owner of the triage process

## direct-to-outcome

After the recommendation, the maintainer gives a direction. When that direction is `wontfix` or `needs-triage`, is the claim still verified (step 3) before the outcome is applied?

- a) No: these directions go straight to step 5. (default)
- b) Yes: every direction passes through the verification.

## override-comment

On a quick override ("move #42 to needs-info", "... to wontfix", "... to ready-for-human"), does the step 5 comment for that state still get written and posted?

- a) Yes: the comment of that state is posted after the maintainer confirms; only `ready-for-agent` asks first whether a brief is wanted. (default)
- b) No: only the role changes (and the close for `wontfix`), without a comment.
