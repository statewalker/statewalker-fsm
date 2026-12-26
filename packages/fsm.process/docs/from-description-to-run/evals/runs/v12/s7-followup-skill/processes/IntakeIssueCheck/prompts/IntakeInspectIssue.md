# Check one issue

The inputs are shown under "Where this state sits" (`read_data` for a variable): `issue`, `namedIssues`, `issueTrackerDoc`.

Read `issueTrackerDoc` in the session's root repository (`Read`): it defines what a claim is and when it is live. Then read `issue` and its comments on the tracker (`Bash`, the `gh` CLI or the session's GitHub tools). Check three things:

- **it is open**;
- **it has no live claim**, as the tracker document defines claims;
- **it is not a duplicate**: it is not marked as one, and it does not restate another issue that stays (search its repository's tracker). Of two issues in `namedIssues` that report the same thing and carry no duplicate mark, only the one created later is the duplicate.

Only read: claim, comment, label and close nothing. If the issue cannot be read, the work has failed; do not guess a verdict.

## Outputs

- `open`, `liveClaim`, `duplicate`: the three findings, each true or false.
- `event`: `passed` when the issue is open, has no live claim and is not a duplicate; otherwise `setAside`.
- `reason` (with `setAside`): one line, no tabs, saying which check failed with the evidence (who holds the claim, which issue it duplicates, when it was closed).

## How the previous visit ended

When the previous verdict was sent back, change only what the reason names.

Done when the three findings are recorded and the issue is marked as passed, or as set aside with a stated reason.
