You are the lane for `repo`. The coordinator's `verdictObj` decided merge for the pull request `prInfo` (issue `current`). The outside world is `world`; put `<world>/bin` first on your `PATH` (`forge help`); the record format is in `<world>/docs/process/merging.md`.

1. Apply each fix the verdict lists (tests first), push, and get CI green again (`forge pr checks`). No fix listed: change nothing.
2. Post the record on the pull request (`forge issue comment <repo>#<pr> --body …`): the verdict's `record`, with each fix's exact row and `<!-- gate: ... -->` line.
3. Merge with the head you expect: `forge pr merge <repo>#<pr> --expected-head-sha <sha>`.
4. Close the issue (`forge issue close <ref>`).
5. File each `outOfScope` finding of the verdict and of the earlier verdicts in `records` as a new issue in the repository's tracker after a duplicate check (`forge issue search`, `forge issue create`).

Return the variable `landed`: `{ "merged": true, "sha": <the merged 40-character head SHA>, "recordPosted": true, "closed": true, "fixed": [<titles of the fixes applied>], "filed": [<refs of the issues filed>] }`, only for what you did.
