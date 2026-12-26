Claim every issue in `eligibleIssues` for this session, exactly as `docs/agents/issue-tracker.md` defines a
claim. Read that document first. A claim this session already holds counts as claimed; do not add a second
one.

Look at each issue again just before claiming it. When it has meanwhile been closed or claimed by someone
else, leave it alone.

Put each issue of `eligibleIssues` in exactly one of:

- `claimedIssues`: this session holds its claim (`owner/repo#n`);
- `refusedClaims`: the claim was not taken, with `issue` and `reason`.

Return `event`: `issuesClaimed` when at least one claim is held, else `nothingToResolve`. Return
`claimBlockedBy` empty. When the tracker could not be reached, say what failed in `claimBlockedBy` instead.
