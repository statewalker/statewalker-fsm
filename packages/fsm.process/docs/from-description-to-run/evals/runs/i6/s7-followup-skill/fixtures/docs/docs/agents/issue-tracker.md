# Issue tracker (sandbox)

The tracker is a folder: `issues/<owner>__<repo>__<n>.json` (`state`, `claim`, `labels`, `comments`), `tickets/<owner>__<repo>__<n>.json` (root tickets), `pulls/<owner>__<repo>__<n>.json` (pull requests: `head`, `headSha`, `branch`, `state`, `ci`, `comments`).

- Claim: set `claim` to the session name; a claim is live for 24 hours.
- Comment: append `{ "body": "..." }` to `comments`.
- CI: run `sh ci.sh` in the repository at the head; write its result (`green` / `red`) to the pull request's `ci`.
- Merge: set the pull request's `state` to `merged` only if its `headSha` equals the expected head; push the head to `main` in the repository.

## Checkpoints
A `Progress:` comment with a table, then one `Waiting on human: …` line per open item. A Wayfinder ticket takes no triage label.
