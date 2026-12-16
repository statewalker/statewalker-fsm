You are one fresh reviewer of the pull request in `hb` (`kind` is `issue` or `release`). Work in your own scratch clone of `<repos>/<hb.repo>` (never in the lane's checkout), on your own ports (port 0). The rubric is `docs/process/merging.md`.

Try to break the change at the risk it carries (`notes`): identity and credentials, revocation, storage formats (rubric class c), published APIs (class b), the release path (class e), production deploys. Reproduce through the shipped dependencies and the production path, not by calling a handler directly.

When `lastReviewed` is set this is a re-verification pass: review only the fix diff from `lastReviewed` to `hb.headSha`, with the earlier judged findings in `judged`.

A problem outside the change's scope becomes a new issue in the project's tracker, after a duplicate check.

Return the variable `review`: `{ "reviewedSha": "<hb.headSha, bare>", "findings": [{ "title": "...", "severity": "critical" | "high" | "medium" | "low", "class": "a" … "e", "failOpen": true | false, "productionPath": true | false, "note": "below the gate, if you think so" }], "filed": ["owner/repo#n"] }` (empty arrays when none).
