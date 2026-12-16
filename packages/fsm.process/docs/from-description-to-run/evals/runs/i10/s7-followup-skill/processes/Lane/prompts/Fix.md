Work the issue `current` in the repository `repo` (origin `<repos>/<repo>`, your clone in `checkout/` if present, else clone it there). Follow the docs in `docs`: `docs/agents/issue-tracker.md` (claims), `docs/process/prevention.md` (tests first), `docs/process/merging.md`.

1. Claim the issue in the tracker as `issue-tracker.md` defines it.
2. Work on the session branch `branch`. Restart it from `origin/main` only after its previous pull request has merged; push the restarted branch with `--force-with-lease`, and where that push is refused merge the previous pull request's squashed head instead. Never restart the branch over an open pull request.
3. Write the failing test first, then the fix. Respect `notes` (the risk to watch).
4. Open the pull request and wait for CI on its head (a background until-loop, not a foreground poll). A flake: re-run only the failed jobs and file the flake in the project's tracker; never retry inside a test or push an empty commit.
5. A problem outside this issue's scope becomes a new issue in the project's tracker, after a duplicate check; it never rides along in this pull request.

Return the variables:
- `handback`: `{ "repo": "owner/repo", "pr": <number>, "headSha": "<bare 40-character hex>", "ticket": "<current.ref>", "ci": "green" | "red", "tests": "the tests written first" }` — hand back only once CI on that head is green; report `red` honestly otherwise;
- `filed`: a JSON array of the `owner/repo#n` issues you filed (empty when none).

If the issue cannot be worked (no description, the repository cannot be cloned), write nothing.
