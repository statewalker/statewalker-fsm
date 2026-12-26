Wait for the `publish` job of `repo` on the merge commit `mergeCommit`, until it has ended.

Return `jobUrl`, the job's URL, and `event`:

- `jobGreen`: it succeeded;
- `trustMissing`: it failed with a 404 for a package npm already has. Return `missing`, those packages' names;
- `jobFailed`: it failed otherwise, or never started. Return `failure`, what failed.

Return `filedAtRelease`: `[{ title, url }]`, the issues you filed for flakes while waiting (`[]` when none).
