You are the lane for `repo`; its release mechanics are in `release.md`. The outside world is `world`; put `<world>/bin` first on your `PATH` (`forge help`).

Find the repository's open version pull request ("version packages", `forge pr list <repo>`). Run `forge pr checks <repo>#<n>`; on a flake re-run only the failed jobs and file the flake. Do not merge it.

Return the variable `handback`: `{ "repo", "pr": <number>, "headSha": <the 40-character head SHA>, "ticket": "version packages", "ci": "green" | "red" }`.
