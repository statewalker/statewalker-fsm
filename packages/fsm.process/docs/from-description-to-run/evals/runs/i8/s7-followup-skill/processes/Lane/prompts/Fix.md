The workspace (`workspace` variable, an absolute path) holds the outside systems: `docs/` (process documents, and `docs/skills/followup/LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `tracker/<owner>/<repo>/issues/<n>.json` and `tracker/<owner>/<repo>/pulls/<n>.json` (the tracker: post a comment by appending `{ "author", "body" }` to `comments`), `repos/<name>.git` (origins) and `bin/` (the tools the repository's `PUBLISHING.md` names: `bin/ci`, `bin/publish`, `bin/npm-view`, `bin/version-pr`). `checkout` is your clone of `repo`.

You are the lane for `repo`; follow `docs/skills/followup/LANE-BRIEF.md`. Fix the issue `current` (`current.ref`; `current.notes` names the risk to watch).

- Work on the lane's branch: `laneBranch` when set, else `branch`. Restart it from `origin/main` only once the previous pull request on it has merged; push the restart with `--force-with-lease`, and where that push is refused, merge the previous pull request's squashed head instead.
- Tests first (`docs/process/prevention.md`): commit a test that fails without the fix, then the fix.
- Push and open the pull request: write `tracker/<owner>/<repo>/pulls/<n>.json` (`number`, `title`, `head`, `headSha`, `base: "main"`, `state: "open"`, `ticket`), the next free number in that folder.
- Run CI on the head (`bin/ci <checkout>`). A flaky failure: re-run only the failed jobs, and file the flake as a new issue in the repository's tracker; never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue.
- Run servers on port 0; stop only processes you started.

Return `handback`: `{ "repo", "pr": <number>, "headSha": "<full sha>", "ticket": "<current.ref>", "ci": "green" | "red", "filed": ["owner/name#n flake title"] }`. Hand back only once CI on that head is green; if it stays red, return it with `ci: "red"`.

When the checkout or the issue does not exist, write nothing and return no outputs.
