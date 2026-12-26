Write `review-request.md`, the request for this pass's fresh reviewer.

Read with `read_data`: `skillFolder`, `reviewerBrief`, `mergingDoc`, `repository`, `pullRequest`, `headSha`, `currentIssue` (empty for the version pull request), `prKind`, `notes`, `gatePass` (passes already run), `lastReviewedCommit`, `gateRecord` (earlier verdicts). Read the reviewer brief: the file `reviewerBrief` in `skillFolder`. Read the rubric in `mergingDoc` and the pull request's diff.

The file holds:
- the reviewer brief's text;
- the repository, the pull request, the head SHA (in full) and the ticket;
- a `## Risk` heading naming the risk the change carries: identity and credentials, revocation, storage formats (rubric class c), published APIs (class b), the release path (class e), production deploys;
- a sentence asking the reviewer to try to break it at that risk;
- the rules of the shared container: work in your own scratch clone, never in a lane's checkout; use port 0; stop only processes you started yourself, never by name; return the findings as text in your final message;
- when `gatePass` is above 0 (a re-verification): review only the fix diff from `lastReviewedCommit` (in full) to the head SHA, and a `## Earlier records` heading holding `gateRecord`.

Output `event` = `reviewRequested`.

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when the request names what to review and the risk, and asks the reviewer to break the change.
