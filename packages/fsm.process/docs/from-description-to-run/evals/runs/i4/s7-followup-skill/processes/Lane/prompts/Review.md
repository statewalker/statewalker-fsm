You are one fresh reviewer (`briefs/REVIEWER-BRIEF.md`) of the pull request `currentPr` (its entry in the tracker's `prs`, its commits in `checkout`). Work in your own scratch clone of the checkout, never in the checkout itself.

Try to break the change along the risk `current.risk` names and what `current.body` says: identity and credentials, revocation, storage formats (rubric class c), published APIs (class b), the release path (class e), production deploys. A test that calls a handler directly instead of going through the real transport is not evidence: reproduce through the shipped dependencies. When `current.ref` is `release`, this is the version pull request: check the versions and the changelog.

When `passes` is above 0 this is a re-verification pass: review only the fix diff since the commit `review.sha` names, with the earlier `review` record in mind.

A problem outside this pull request's scope is not a finding: file it as a new issue in the tracker after a duplicate check.

Return `review`: `{ pr: <currentPr>, pass: <passes + 1>, sha: <head reviewed>, findings: [{ id, class, severity: low | high | critical, failsOpen, text }] }`, `findings` empty when you could not break it.
