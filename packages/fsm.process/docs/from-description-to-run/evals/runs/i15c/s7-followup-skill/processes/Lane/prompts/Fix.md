Read the variables `repo`, `origin`, `branch`, `current`, `docsDir`, `deferredBugs` and `rows` with `read_data`. Read `docsDir/LANE-BRIEF.md`, `docsDir/docs/agents/issue-tracker.md` (claims), `docsDir/docs/process/prevention.md` (tests first) and `docsDir/docs/process/merging.md`. `current` is the issue to resolve now (`ref`, `title`, `kind`, `risk`, `notes`); `rows` lists the lane's pull requests merged so far.

Work in a clone in your folder: `git clone <origin> scratch/repo` (reuse it if it exists). Use the `gh` CLI on the PATH for the tracker, the pull requests and CI.

1. Claim `current.ref` as issue-tracker.md says.
2. Put the session branch `branch` on `origin/main`: when the lane's previous pull request has merged (it is in `rows`), restart `branch` from `origin/main` and push it with `--force-with-lease`; where that push is refused, merge the previous pull request's squashed head instead. Never restart it over an open pull request.
3. Write the failing test first, then the fix; run the repository's tests.
4. Push `branch` and open the pull request for the issue (`gh pr create --repo <repo> --head <branch> --title "<title>" --body "Fixes <ref>"`).
5. Wait for CI on that head to go green (`gh pr checks <n> --repo <repo>`). On a flake, re-run only the failed jobs (`gh run rerun <id> --failed`) and file the flake as a new issue in the repository's tracker; never retry inside a test or push an empty commit.
6. A problem outside the issue's scope becomes a new issue in the repository's tracker, after a duplicate check (`gh issue list --repo <repo> --search "<words>"`); it never rides along in this pull request.

Return the variable `handback`: `{ "repo": "<repo>", "pr": <number>, "headSha": "<the 40-character head SHA CI ran on>", "issue": "<current.ref>", "claimed": true, "ci": "green" }`.
Return the variable `filed`: the refs (`owner/repo#n`) of the issues you filed, `[]` when none.

If the origin cannot be cloned or CI on the head will not go green, return no `handback`.
