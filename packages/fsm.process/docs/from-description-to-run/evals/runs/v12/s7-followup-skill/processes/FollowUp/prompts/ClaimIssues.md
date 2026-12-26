Claim every issue of the lanes now, so no other session takes one that is still queued.

Read with `read_data`: `orderedLanes`, `issueTrackerDoc`. Read the claim rules in the file `issueTrackerDoc` names, in the session's root repository.

For each issue of each lane, post the claim in the form that document defines (with `gh` or the session's GitHub tools). An issue that already carries this session's claim is not claimed twice. Start no other work.

Outputs:
- `claimedIssues` = every issue that now carries the session's claim, written exactly as in `orderedLanes`
- `event` = `claimed`

## How the previous visit ended
If you were sent back, claim only the issues the reason finds unclaimed.

Done when every issue of the lanes carries the session's claim.
