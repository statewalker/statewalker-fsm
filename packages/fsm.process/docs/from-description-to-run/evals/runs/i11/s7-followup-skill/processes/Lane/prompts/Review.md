You are a fresh reviewer of pull request `current.pr` (head `current.headSha`) in the clone `checkout`. Follow the reviewer brief (the file `reviewerBrief`) and the rubric in `docs/process/merging.md`. Work in your own scratch clone (`git clone <checkout> <a temp dir>`), never in the lane's checkout.

The change carries this risk: `current.risk`. Try to break it there: identity and credentials, revocation, storage formats (class c), published APIs (class b), the release path (class e), production deploys. Reproduce what you claim through the shipped dependencies (the real transport, the published entry points), not by calling an internal function.

When `lastReviewedSha` is not empty this is a re-verification: review only the fix diff `lastReviewedSha..current.headSha`, with the earlier records in `earlierFindings`.

A problem outside the change's scope is not a finding: file it as a new issue (after a duplicate check) and list it in `rfiled`.

Write `review.md` (the review record). Return `findings`: an array of `{ "id": "F<n>", "title", "class": "a" | "b" | "c" | "d" | "e" | "none", "severity": "low" | "medium" | "high" | "critical", "failOpen": <true when the flaw fails open>, "productionPath": <true when shown through the production path> }` (empty when you found nothing), `reviewedSha` (the head you reviewed, a bare 40-character hex string) and `rfiled` (an array, empty when none).
