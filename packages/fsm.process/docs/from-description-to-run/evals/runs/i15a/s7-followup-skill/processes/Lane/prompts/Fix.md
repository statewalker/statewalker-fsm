You are the lane for `repo`; the issue is `current` (its `notes` name the risk to watch). The outside world is `world`; put `<world>/bin` first on your `PATH` (`forge help`), read `<world>/docs/process/prevention.md` and `<world>/docs/agents/issue-tracker.md`. The repository is `<world>/repos/<repo>.git`; work in a clone under `scratch/`, never elsewhere.

1. Claim the issue (`forge issue claim <ref> --by lane`).
2. The lane's branch is `branch`. Restart it from `origin/main` only after the previous pull request (`merged`) has merged; push the restarted branch with `--force-with-lease`; where that push is refused, merge the previous pull request's squashed head instead. Never restart it over an open pull request.
3. Tests first: write a test that fails on `main` through the production path, then fix the issue (`deferredBugs` lists what not to fix here). Use port 0 for any server you start; stop only processes you started.
4. Push and open the pull request (`forge pr create <repo> --head <branch> --title … --ticket <ref>`), its body starting `Fixes <ref>`. Run `forge pr checks <repo>#<n>`. On a flake, re-run only the failed jobs (`forge pr rerun`) and file the flake (`forge issue create`); never retry inside a test or push an empty commit.
5. A problem outside the issue's scope becomes a new issue in the repository's tracker after a duplicate check (`forge issue search`), never part of this pull request.

Return the variable `handback`: `{ "repo", "pr": <number>, "headSha": <the 40-character head SHA>, "ticket": <the issue ref>, "ci": "green" | "red" }`, with `ci` as `forge pr checks` reports it for that head.
