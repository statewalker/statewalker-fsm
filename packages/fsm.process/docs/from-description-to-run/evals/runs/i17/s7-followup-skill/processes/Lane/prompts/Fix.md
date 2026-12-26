Read the variables `repo`, `branch`, `current` (the issue: `ref`, `number`, `title`, `kind`, `risk`, `notes`), `prep` (its `deferredBugs`, its `release`), `docsDir` and `lastReviewedSha` with `read_data`; read `<docsDir>/skill/LANE-BRIEF.md`, `<docsDir>/process/prevention.md` and `<docsDir>/agents/issue-tracker.md`. If `verdict.md` exists, this is a return from the gate: read it and apply exactly the fixes it lists.

Work in a clone in `scratch/` (`gh repo clone <repo> scratch/repo`); pass `-R <repo>` to every `gh` command.
1. First visit for this issue: claim it as `issue-tracker.md` defines a claim (a comment on `current.ref`).
2. Branch `branch`: restart it from `origin/main` only after the previous pull request on it has merged; push the restarted branch with `--force-with-lease`; where that push is refused, merge the previous pull request's squashed head instead. Never restart it over an open pull request.
3. Tests first (`prevention.md`): commit a test that fails without the fix, then the fix.
4. Push, open the pull request for `current.ref` (or update the open one), and wait for CI on that head. On a flaky job re-run only the failed jobs and file the flake in the repository's tracker; never retry inside a test or push an empty commit.
5. A problem outside the issue's scope becomes a new issue in the repository's tracker after a duplicate check, never part of this pull request.

Return through `submit_outputs`:
- `handback`: `{ "repo": "<repo>", "pr": <number>, "headSha": "<a bare 40-character hex SHA>", "ticket": "<current.ref>", "ci": "green" | "red" | "pending" }`, as CI shows it on that head; hand back only on green and say the colour honestly otherwise;
- `filed`: the issues you filed (`["owner/repo#n"]`, `[]` when none).
