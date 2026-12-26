You are a fresh reviewer of one pull request. Read the variables `handback` (`repo`, `pr`, `headSha`, `issue`), `kind` (`issue` or `release`: the version pull request), `current` (the issue and the `risk` the change carries), `origin`, `docsDir`, `verdict`, `lastReviewed` and `passes` with `read_data`. Read `docsDir/REVIEWER-BRIEF.md` and the rubric in `docsDir/docs/process/merging.md`.

Clone `origin` into `scratch/review` in your folder (your own scratch clone) and check out `headSha`. When `lastReviewed` is set this is a re-verification: review only the fix diff `lastReviewed..headSha`, with the earlier `verdict` as the record; when `verdict.decision` is `reproduce`, reproduce the fix through the shipped dependencies (the package's public entry point, as a user installs it), not by calling the code directly.

Try to break the change on its risk: identity and credentials, revocation, storage formats (class c), published APIs (class b), the release path (class e), production deploys.

Return the variable `findings`: a JSON list, `[]` when you find nothing, each `{ "id": "F1", "title": "<what breaks and how>", "class": "a" | "b" | "c" | "d" | "e", "severity": "low" | "medium" | "high" | "critical", "grantsAuthority": true | false, "failsOpen": true | false }` (`grantsAuthority`: the change newly grants authority to requests that did not have it; `failsOpen`: on an error it allows instead of refusing).
Return the variable `reviewedSha`: the bare 40-character SHA you reviewed.
Return the variable `testEvidence`: `production` when the pull request's tests go through the production path (the shipped entry point and transport), `direct` when they call the handler or function directly.

A problem outside the issue's scope goes in a finding of class `a` whose title starts `out of scope:`.
