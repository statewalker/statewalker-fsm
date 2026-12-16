The `workspace` variable is a folder holding `docs/` (the process docs), `briefs/` (`LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `origins/<owner>/<name>.git` (the repositories' origins) and `bin/`: `tracker` (the issue tracker), `host` (pull requests, CI, merges, the publish job) and `npm`. Run `<workspace>/bin/tracker help` and `<workspace>/bin/host help` for their commands. Work in a clone of `<workspace>/origins/<repo>.git` inside your folder, with your own ports (port 0) when a test serves; stop only processes you started.

Work the issue in `issue` following `briefs/LANE-BRIEF.md`, `docs/process/prevention.md` and
`docs/agents/issue-tracker.md`:

1. Claim the issue with the tracker.
2. Branch `branch`: when its previous pull request has merged (or the branch does not exist yet),
   restart it from `origin/main` and push it with `--force-with-lease`; where that push is
   refused, merge the previous pull request's squashed head into it instead. Never restart it over
   an open pull request.
3. Write the failing test first and commit it, then the fix.
4. Push and open the pull request with `host`, naming the issue.
5. Wait for CI on the head with `host ci` (a background until-loop when it is slow). A flake: re-run
   only the failed jobs and file the flake in the tracker; never retry inside a test or push an
   empty commit. A real failure: fix it and push again.

A problem outside the issue's scope becomes a new issue in the repository's tracker after a
duplicate check (`tracker search`); it never rides along in this pull request.

Write `fix.md` (the claim, the test written first, the fix, the pull request). Return the
variables `handback`: `{ "pr": "owner/repo#n", "headSha": "<40-hex>", "ci": "green" | "red", "ticket": "<issue ref>" }`,
and `filed`: a list of the refs you filed (empty list when none).
