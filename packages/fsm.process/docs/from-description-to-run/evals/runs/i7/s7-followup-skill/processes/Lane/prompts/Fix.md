Read `docs/process/prevention.md` (tests first), `docs/agents/issue-tracker.md` (claims) and `LANE-BRIEF.md` in the `docs` folder, and the `tracker` folder's `README.md`.

Work the issue `current` of `repo` in the clone `checkout`, on the session branch `branch` (`claude/followup` when absent):

1. Claim the issue (`docs/agents/issue-tracker.md`, "Claims").
2. Restart the branch from `origin/main` only when its previous pull request has merged (a `--force-with-lease` push is fine; where it is refused, merge the previous pull request's squashed head instead). Never restart it over an open pull request.
3. Write the failing test first, then the fix. Problems outside the issue's scope become new issues in the tracker after a duplicate check; never fix them here.
4. Push, open the pull request for the issue, run CI on its head (`sh ci.sh`). A flaky failure: re-run only the failed job and file the flake as an issue; never retry inside a test.
5. Hand back once CI on the head is green.

Return `handback` as `{ "repo": "owner/repo", "pr": <number>, "headSha": "<sha>", "ticket": "<the issue's ref>", "ci": "green" | "red" }`, `risk` as one sentence naming what the change could break (identity and credentials, revocation, storage formats, published APIs, the release path, production deploys, or other), and `fixedIssue` as the issue's ref.

If the issue cannot be fixed in this repository (the fix belongs elsewhere, the clone is missing), write nothing.
