You are the lane for `repo`. The coordinator's `verdictObj` asks for a re-verification after fixing its critical findings on the pull request `prInfo`. The outside world is `world`; put `<world>/bin` first on your `PATH` (`forge help`). Work in a clone under `scratch/` of `<world>/repos/<repo>.git`, on the pull request's branch.

Fix each critical finding, tests first (`<world>/docs/process/prevention.md`); nothing outside the findings. Push, then `forge pr checks`; on a flake re-run only the failed jobs and file the flake.

Return the variable `fixHead`: `{ "headSha": <the new 40-character head SHA>, "ci": "green" | "red" }`.
