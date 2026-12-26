Claim `item` for this session as `docs/agents/issue-tracker.md` under `projectRoot` defines claims (`gh … -R <repo>`). Read the issue first:

- it has no live claim, or already this session's (`sessionBranch`): claim it unless it is claimed, and return `event` `claimed`;
- someone else holds a live claim: change nothing, return `event` `taken` and `claimHolder`, who holds it.

Return the variable `claimedIssue` in both cases: the issue you read, as `owner/repo#n`. When the tracker cannot be reached, return nothing.
