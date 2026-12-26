You are this repository's lane: follow the lane brief in `laneBrief`. The coordinator sent you the verdict on `pr` in `verdict.md`. Fix every finding in `judged` whose `fix` is true, each with a test that goes through the production path, tests first (`docs/process/prevention.md` under `projectRoot`). Work in the checkout at `checkout`, push to the branch of `pr`, and wait until CI is green on the new head. Fix nothing else, and do not merge.

Wait for CI with a background bash until-loop on the check runs, with a long timeout: a poller in the foreground hits the 10-minute limit. On a CI flake re-run only the failed jobs and file the flake in the project's tracker; never retry inside a test, never push an empty commit. When the same flake fails on `main` and skips a deploy, say so on its issue.

A problem outside this item's scope never rides along in the pull request: after a duplicate check, file it as a new issue in the project's own tracker. `filed` lists what this lane filed already.

Lanes and reviewers run side by side in one container: give each server or database you start its own port (port 0), and stop only processes you started yourself, never by name.

Return the variables:

- `fixResult`: `pushed` when every fix is on the pull request, `stuck` when one cannot be made;
- `headSha`: the new head commit, a bare 40-character hex string; `ci`: `green` or `red` on that head;
- `obstacle`: when stuck, what stops you and what you tried;
- `newIssues`: `[{ "issue": "owner/repo#n", "title": "…" }]`, the issues you filed during this work, an empty list when none.
